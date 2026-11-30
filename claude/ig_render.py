"""Рендер картинок Instagram Zenith: посты (единый стиль) и сторис-серии (светлый информационный стиль).

Пример:
  import sys; sys.path.insert(0, "claude"); import ig_render as r
  r.render_post("photo.jpg", "ig/2026-12-08-x.jpg", "Сколько [градусов]\nвыдержит краска?", "Подзаголовок")
  r.render_story_cover("photo.jpg", "ig/story-...-1.jpg", "Заголовок\n[акцент]", "Подзаголовок")
  r.render_story_fact("ig/story-...-2.jpg", "Тема", "2–3", "суток", "до пешеходной нагрузки", "Пояснение", note="Марка")
Квадратные скобки — красный акцент (один на картинку), \n — перенос строки, неразрывный пробел \u00a0 перед °C, кг, м².
Шрифты Inter: /usr/share/fonts/opentype/inter/ (если нет — установить Inter).
"""
import re
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont

FONT_DIR = "/usr/share/fonts/opentype/inter/"
EXB = FONT_DIR + "Inter-ExtraBold.otf"
REG = FONT_DIR + "Inter-Regular.otf"
MED = FONT_DIR + "Inter-Medium.otf"
DISP = FONT_DIR + "InterDisplay-ExtraBold.otf"

RED = (255, 59, 48)
WHITE = (255, 255, 255)
BG_DARK = (20, 20, 22)
PAPER = (243, 241, 237)
INK = (20, 20, 22)
GREY = (88, 88, 92)
LIGHTGREY = (140, 140, 144)

import os
REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(REPO, "ig", "2026-11-23-mozhno-li-krasit-metall-zimoj.jpg")  # логотип берётся из образца


def font(path, size):
    return ImageFont.truetype(path, size)


# ---------- логотип из образца ----------
def extract_logo():
    im = np.array(Image.open(REF).convert("RGB")).astype(float)
    crop = im[1218:1294, 64:376]
    bg = np.array([20, 20, 22], float)
    a = (crop.max(axis=2) - 20) / (255 - 20)
    a = np.clip(a, 0, 1)
    a[a < 0.04] = 0
    safe = np.where(a > 0, a, 1)[..., None]
    col = (crop - bg * (1 - a[..., None])) / safe
    col = np.clip(col, 0, 255)
    rgba = np.dstack([col, a * 255]).astype(np.uint8)
    logo = Image.fromarray(rgba, "RGBA")
    bbox = logo.getbbox()
    return logo.crop(bbox)


LOGO_WHITE = extract_logo()


def logo_dark():
    arr = np.array(LOGO_WHITE).astype(float)
    r, g, b, a = arr[..., 0], arr[..., 1], arr[..., 2], arr[..., 3]
    redness = np.clip((r - g) / 180.0, 0, 1)[..., None]
    ink = np.array(INK, float)
    red = np.array(RED, float)
    col = ink * (1 - redness) + red * redness
    out = np.dstack([col, a]).astype(np.uint8)
    return Image.fromarray(out, "RGBA")


LOGO_DARK = logo_dark()


def paste_logo(canvas, logo, x, y, h):
    w = round(logo.width * h / logo.height)
    lg = logo.resize((w, h), Image.LANCZOS)
    canvas.alpha_composite(lg, (x, y))


# ---------- текст с одним красным акцентом ----------
def parse(line):
    """'Сколько [градусов]' -> [(text, accent?)]"""
    parts = re.split(r"(\[[^\]]*\])", line)
    out = []
    for p in parts:
        if not p:
            continue
        if p.startswith("["):
            out.append((p[1:-1], True))
        else:
            out.append((p, False))
    return out


def draw_rich(draw, x, baseline, line, fnt, color, accent=RED):
    cx = x
    for text, acc in parse(line):
        draw.text((cx, baseline), text, font=fnt, fill=accent if acc else color, anchor="ls")
        cx += draw.textlength(text, font=fnt)
    return cx


def rich_width(draw, line, fnt):
    return sum(draw.textlength(t, font=fnt) for t, _ in parse(line))


def wrap(draw, text, fnt, maxw):
    words = text.split(" ")
    lines, cur = [], ""
    for w in words:
        t = (cur + " " + w).strip()
        if draw.textlength(t, font=fnt) <= maxw:
            cur = t
        else:
            lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    return lines


def cover(img, W, H, fx=0.5, fy=0.5, zoom=1.0):
    img = img.convert("RGB")
    s = max(W / img.width, H / img.height) * zoom
    nw, nh = round(img.width * s), round(img.height * s)
    img = img.resize((nw, nh), Image.LANCZOS)
    x = round((nw - W) * fx)
    y = round((nh - H) * fy)
    return img.crop((x, y, x + W, y + H))


# ---------- ПОСТ 1080x1350 ----------
def render_post(photo, out, headline, subtitle, fx=0.5, fy=0.5, zoom=1.0, darken=0.0):
    W, H = 1080, 1350
    base = cover(Image.open(photo), W, H, fx, fy, zoom).convert("RGBA")
    if darken:
        base = Image.alpha_composite(base, Image.new("RGBA", (W, H), (0, 0, 0, int(255 * darken))))
    # тёмный градиент снизу
    grad = np.zeros((H, W, 4), np.uint8)
    grad[..., :3] = BG_DARK
    y = np.arange(H)
    y0, y1 = 520, 1100
    t = np.clip((y - y0) / (y1 - y0), 0, 1)
    t = t * t * (3 - 2 * t)
    alpha = (t * 255).astype(np.uint8)
    grad[..., 3] = alpha[:, None]
    canvas = Image.alpha_composite(base, Image.fromarray(grad, "RGBA"))
    d = ImageDraw.Draw(canvas)

    fh = font(EXB, 92)
    fs = font(REG, 34)
    ff = font(REG, 24)
    X = 74
    hl = headline.split("\n")
    sub = subtitle.split("\n") if subtitle else []
    sub_pitch = 46
    last_sub_base = 1118
    first_sub_base = last_sub_base - sub_pitch * (len(sub) - 1)
    last_hl_base = first_sub_base - 80 if sub else last_sub_base
    pitch = 94
    for i, line in enumerate(hl):
        b = last_hl_base - pitch * (len(hl) - 1 - i)
        assert rich_width(d, line, fh) <= W - 2 * X, f"headline too wide: {line}"
        draw_rich(d, X, b, line, fh, WHITE)
    for i, line in enumerate(sub):
        assert d.textlength(line, font=fs) <= W - 2 * X, f"subtitle too wide: {line}"
        d.text((X, first_sub_base + i * sub_pitch), line, font=fs, fill=(231, 231, 232), anchor="ls")
    paste_logo(canvas, LOGO_WHITE, 73, 1227, 58)
    d.text((1007, 1245), "Опт от 200 кг", font=ff, fill=(217, 217, 218), anchor="rs")
    d.text((1007, 1279), "Доставка по Казахстану", font=ff, fill=(217, 217, 218), anchor="rs")
    canvas.convert("RGB").save(out, "JPEG", quality=92, optimize=True, progressive=True)


# ---------- СТОРИС 1080x1920, светлый стиль ----------
SW, SH = 1080, 1920
SX = 80


def story_footer(canvas, d, note=None):
    paste_logo(canvas, LOGO_DARK, SX, 1612, 52)
    if note:
        d.text((SW - SX, 1648), note, font=font(REG, 26), fill=LIGHTGREY, anchor="rs")


def render_story_cover(photo, out, headline, subtitle, fx=0.5, fy=0.5, zoom=1.0):
    canvas = Image.new("RGBA", (SW, SH), PAPER + (255,))
    ph_h = 1060
    ph = cover(Image.open(photo), SW, ph_h, fx, fy, zoom).convert("RGBA")
    canvas.alpha_composite(ph, (0, 0))
    d = ImageDraw.Draw(canvas)
    fh = font(EXB, 88)
    fs = font(REG, 38)
    y = ph_h + 150
    for line in headline.split("\n"):
        assert rich_width(d, line, fh) <= SW - 2 * SX, f"too wide: {line}"
        draw_rich(d, SX, y, line, fh, INK)
        y += 96
    y += 18
    for line in wrap(d, subtitle, fs, SW - 2 * SX):
        d.text((SX, y), line, font=fs, fill=GREY, anchor="ls")
        y += 52
    story_footer(canvas, d)
    canvas.convert("RGB").save(out, "JPEG", quality=92, optimize=True, progressive=True)


def render_story_fact(out, label, number, unit, statement, body, note=None, cta=None):
    canvas = Image.new("RGBA", (SW, SH), PAPER + (255,))
    d = ImageDraw.Draw(canvas)
    ops = []  # (y_baseline, kind, payload)
    fl = font(MED, 34)
    y = 0
    ops.append((y, "text", (label, fl, LIGHTGREY, SX)))
    size = 300
    fn = font(DISP, size)
    while d.textlength(number, font=fn) > SW - 2 * SX:
        size -= 10
        fn = font(DISP, size)
    y += 60 + int(size * 0.73)
    ops.append((y, "text", (number, fn, RED, SX - 6)))
    if unit:
        fu = font(EXB, 76)
        y += 110
        ops.append((y, "text", (unit, fu, INK, SX)))
    fst = font(EXB, 62)
    y += 130
    first = True
    for part in statement.split("\n"):
        for line in wrap(d, part, fst, SW - 2 * SX):
            if not first:
                y += 74
            first = False
            ops.append((y, "text", (line, fst, INK, SX)))
    fb = font(REG, 38)
    y += 40
    for para in body.split("\n"):
        for line in wrap(d, para, fb, SW - 2 * SX):
            y += 54
            ops.append((y, "text", (line, fb, GREY, SX)))
        y += 18
    block_h = y + 20  # от верха подписи до низа текста
    top, bottom = 300, (1330 if cta else 1520)
    off = top + max(0, (bottom - top - block_h) // 2)
    for yy, kind, (t, f, c, x) in ops:
        d.text((x, yy + off), t, font=f, fill=c, anchor="ls")
    end = y + off
    if cta:
        fc = font(MED, 36)
        cy = 1500 - 54 * (len(cta) - 1)
        assert end < cy - 70, f"body overlaps CTA on {out}: end={end}"
        for line in cta:
            draw_rich(d, SX, cy, line, fc, INK)
            cy += 54
    else:
        assert end < 1560, f"text too long on {out}: end={end}"
    story_footer(canvas, d, note)
    canvas.convert("RGB").save(out, "JPEG", quality=92, optimize=True, progressive=True)
