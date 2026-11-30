"""Zenith Instagram — живые сторис и посты в разных стилях (v2, с 30.11.2026).

Шрифты: claude/fonts (Unbounded — заголовки и цифры, Onest — текст; OFL). Логотипы: claude/assets (векторные с сайта, отрисованы в PNG).
Примитивы: canvas, band (фото-лента), fullbleed (фото во весь кадр), blurred_bg, vgrad (градиент), fit (подбор кегля), para, logo, save.
Пример сборки серий и поста: claude/ig_examples/build_2026-12.py. Фото объектов: https://zenith-invest.kz/assets/proj/<slug>/g1..g4.webp
"""
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

import os
HERE = os.path.dirname(os.path.abspath(__file__))
FD = os.path.join(HERE, "fonts") + "/"
UNB = FD + "Unbounded.ttf"
ONE = FD + "Onest.ttf"
LOGO_W = Image.open(os.path.join(HERE, "assets", "logo-white.png")).convert("RGBA")
LOGO_D = Image.open(os.path.join(HERE, "assets", "logo-dark.png")).convert("RGBA")

RED = (255, 59, 48)
WHITE = (255, 255, 255)
INK = (14, 14, 16)
SOFT = (205, 205, 210)
W, H = 1080, 1920
X = 80


def F(path, size, wght):
    f = ImageFont.truetype(path, size)
    f.set_variation_by_axes([wght])
    return f


def fit(text, path, wght, maxw, start, minsize=20):
    size = start
    d = ImageDraw.Draw(Image.new("RGB", (10, 10)))
    while size > minsize:
        f = F(path, size, wght)
        if d.textlength(text, font=f) <= maxw:
            return f
        size -= 2
    return F(path, minsize, wght)


def crop(img, w, h, fx=0.5, fy=0.5, zoom=1.0):
    img = img.convert("RGB")
    s = max(w / img.width, h / img.height) * zoom
    nw, nh = round(img.width * s), round(img.height * s)
    img = img.resize((nw, nh), Image.LANCZOS)
    x = round((nw - w) * fx)
    y = round((nh - h) * fy)
    return img.crop((x, y, x + w, y + h))


def sharpen(img):
    return img.filter(ImageFilter.UnsharpMask(radius=2, percent=60, threshold=2))


def grain(img, amount=6, seed=1):
    rng = np.random.default_rng(seed)
    a = np.array(img.convert("RGB")).astype(np.int16)
    n = rng.normal(0, amount, a.shape[:2])[..., None]
    a = np.clip(a + n, 0, 255).astype(np.uint8)
    return Image.fromarray(a, "RGB")


def vgrad(w, h, top_alpha, bottom_alpha, color=(0, 0, 0), y0=0.0, y1=1.0):
    y = np.linspace(0, 1, h)
    t = np.clip((y - y0) / max(1e-6, (y1 - y0)), 0, 1)
    t = t * t * (3 - 2 * t)
    a = top_alpha + (bottom_alpha - top_alpha) * t
    arr = np.zeros((h, w, 4), np.uint8)
    arr[..., :3] = color
    arr[..., 3] = (a * 255).astype(np.uint8)[:, None]
    return Image.fromarray(arr, "RGBA")


def canvas(color):
    return Image.new("RGBA", (W, H), color + (255,))


def logo(c, white=True, x=X, y=1600, h=46):
    lg = LOGO_W if white else LOGO_D
    w = round(lg.width * h / lg.height)
    c.alpha_composite(lg.resize((w, h), Image.LANCZOS), (x, y))


def text(d, xy, s, f, fill, anchor="ls"):
    d.text(xy, s, font=f, fill=fill, anchor=anchor)


def lines(d, x, y, items, f, fill, lh):
    for s in items:
        text(d, (x, y), s, f, fill)
        y += lh
    return y


def wrap(d, s, f, maxw):
    out, cur = [], ""
    for w_ in s.split(" "):
        t = (cur + " " + w_).strip()
        if d.textlength(t, font=f) <= maxw:
            cur = t
        else:
            out.append(cur)
            cur = w_
    if cur:
        out.append(cur)
    return out


def para(d, x, y, s, f, fill, lh, maxw=W - 2 * X):
    for p in s.split("\n"):
        y = lines(d, x, y, wrap(d, p, f, maxw), f, fill, lh)
    return y


def save(c, path):
    img = c.convert("RGB")
    img = grain(img, 4)
    img.save(path, "JPEG", quality=92, optimize=True, progressive=True)


def band(c, photo, y, h=None, fx=0.5, fy=0.5, zoom=1.0):
    ph = Image.open(photo).convert("RGB")
    if h is None:
        h = round(W * ph.height / ph.width)
    p = sharpen(crop(ph, W, h, fx, fy, zoom)).convert("RGBA")
    c.alpha_composite(p, (0, y))
    return y + h


def fullbleed(photo, fx=0.5, fy=0.5, zoom=1.0, darken=0.3):
    ph = sharpen(crop(Image.open(photo), W, H, fx, fy, zoom)).convert("RGBA")
    if darken:
        ph = Image.alpha_composite(ph, Image.new("RGBA", (W, H), (0, 0, 0, int(255 * darken))))
    return ph


def blurred_bg(photo, darken=0.55):
    ph = crop(Image.open(photo), W, H).filter(ImageFilter.GaussianBlur(40)).convert("RGBA")
    return Image.alpha_composite(ph, Image.new("RGBA", (W, H), (0, 0, 0, int(255 * darken))))
