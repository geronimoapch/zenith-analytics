import sys, os, math, random
import numpy as np
sys.path.insert(0, "/home/claude/zenith-analytics/claude")
from ig_render_v2 import *
from ig_render_v2 import LOGO_W
O = "/home/claude/work/out_ny/"; MAXW = W - 2 * X
NAVY = (12, 18, 38); ORANGE = (192, 54, 44); PW, PH = 1080, 1350; M = 72
def garland(c, w, y0, sag, n, seed=3):
    d = ImageDraw.Draw(c); pts = []
    for i in range(201):
        t = i / 200; x = t * w; y = y0 + sag * math.sin(math.pi * t); pts.append((x, y))
    d.line(pts, fill=(70, 80, 110), width=3)
    rnd = random.Random(seed)
    glow = Image.new("RGBA", c.size, (0, 0, 0, 0)); g = ImageDraw.Draw(glow)
    for k in range(n):
        t = (k + 0.5) / n; x = t * w; y = y0 + sag * math.sin(math.pi * t) + 16
        col = RED if k % 3 else (255, 214, 120)
        g.ellipse((x - 26, y - 26, x + 26, y + 26), fill=col + (70,))
        d.ellipse((x - 9, y - 12, x + 9, y + 12), fill=col)
    glow = glow.filter(ImageFilter.GaussianBlur(14)); c.alpha_composite(glow)
def snow(c, n, seed=1, ymax=None):
    rnd = random.Random(seed); d = ImageDraw.Draw(c)
    for _ in range(n):
        x, y, r = rnd.uniform(0, c.width), rnd.uniform(0, ymax or c.height), rnd.choice([2, 2, 3, 4])
        d.ellipse((x - r, y - r, x + r, y + r), fill=(255, 255, 255, rnd.randint(60, 160)))
def putlogo(c, x, y, w=200):
    l = LOGO_W.resize((w, round(LOGO_W.height * w / LOGO_W.width)), Image.LANCZOS); c.alpha_composite(l, (x, y - l.height))

# ---- пост 31.12 «Гирлянда» с фото: Павлодарский НХЗ вечером в огнях (наш объект, zenith-invest.kz/proekty/pavlodarskii-neftekhimicheskii-zavod/, g3)
SRCD = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets", "src")
SRC = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets", "src", "pavlodarskii-nhz-g3.webp")
def night(img):
    # холодный вечерний тон: небо темнее и синее, огни сохраняются
    a = np.asarray(img.convert("RGB")).astype(np.float32)
    warm = a[..., :1] - a[..., 2:3]                # тёплые огни (R > B) не трогаем
    k = np.clip((warm + 10) / 70, 0, 1)
    dark = a * np.array([0.5, 0.58, 0.8])          # небо и холодные части — в вечер
    return Image.fromarray(np.clip(dark * (1 - k) + a * k, 0, 255).astype(np.uint8), "RGB")
ph = night(sharpen(crop(Image.open(SRC), PW, PH, fx=0.5, fy=0.5))).convert("RGBA")
c = ph
c.alpha_composite(vgrad(PW, PH, 0.55, 0.0, NAVY, 0.0, 0.22))
c.alpha_composite(vgrad(PW, PH, 0.0, 0.93, (8, 10, 22), 0.36, 0.72))
snow(c, 110, ymax=700); garland(c, PW, 40, 110, 11)
d = ImageDraw.Draw(c)
text(d, (M - 8, 900), "2027", fit("2027", UNB, 900, PW - 2 * M, 260), WHITE)
text(d, (M, 990), "С Новым годом!", F(UNB, 64, 800), RED)
lines(d, M, 1080, ["Металлу — без ржавчины.", "Полам — без пыли.", "Кровлям — без протечек.", "Огню — только бенгальский."], F(ONE, 40, 500), (225, 228, 238), 54)
putlogo(c, PW - M - 200, PH - M + 6)
grain(c.convert("RGB"), 4).save(O + "2026-12-31-novyj-god.jpg", "JPEG", quality=92, optimize=True, progressive=True)

# ---- сторис 31.12 квиз
def frame_q(n, q, hint, path, bg=INK, photo=None, fx=0.5, fy=0.5):
    if photo:  # фото во весь кадр (Unsplash), затемнение под белый текст
        c = sharpen(crop(Image.open(photo), W, H, fx=fx, fy=fy)).convert("RGBA")
        c.alpha_composite(Image.new("RGBA", (W, H), (8, 10, 22, 70)))
        c.alpha_composite(vgrad(W, H, 0.55, 0.0, (8, 10, 22), 0.0, 0.3))
        c.alpha_composite(vgrad(W, H, 0.0, 0.9, (8, 10, 22), 0.38, 0.75))
    else:
        c = canvas(bg)
    snow(c, 90, seed=n); d = ImageDraw.Draw(c)
    text(d, (X, 330), f"Новогодний квиз, вопрос {n}", F(ONE, 36, 500), SOFT)
    text(d, (X - 10, 900), "?", F(UNB, 520, 900), RED)
    fq = fit(max(q, key=len), UNB, 800, MAXW, 70)
    y = lines(d, X, 1080, q, fq, WHITE, int(fq.size * 1.2))
    para(d, X, y + 50, hint, F(ONE, 40, 500), SOFT, 54)
    logo(c); save(c, path)
def frame_a(big, sub, body, path, bg, inkbig=WHITE):
    c = canvas(bg); d = ImageDraw.Draw(c)
    text(d, (X, 330), "Ответ", F(ONE, 36, 600), (255, 230, 226))
    text(d, (X - 8, 760), big, fit(big, UNB, 900, MAXW, 260), inkbig)
    text(d, (X, 880), sub, fit(sub, UNB, 800, MAXW, 64), INK)
    para(d, X, 1030, body, F(ONE, 46, 500), WHITE, 62)
    logo(c); save(c, path)
frame_q(1, ["Сколько краски уходит", "на одну покраску", "Эйфелевой башни?"], "Ответ — на следующем кадре. Загадайте число.", O + "story-2026-12-31-kviz-1.jpg",
        photo=os.path.join(SRCD, "eiffel-unsplash-HN-5Z6AmxrM.jpg"), fy=0.35)  # Unsplash HN-5Z6AmxrM
frame_a("60 тонн", "раз в 7 лет", "Столько уходит на один слой. Для сравнения: это 300 наших минимальных заказов по 200 кг.", O + "story-2026-12-31-kviz-2.jpg", RED)
frame_q(2, ["Какого цвета", "мост Золотые Ворота", "в Сан-Франциско?"], "Подсказка: не золотого и не красного.", O + "story-2026-12-31-kviz-3.jpg",
        photo=os.path.join(SRCD, "golden-gate-fog-unsplash-A0Y73H9Xu7Q.jpg"), fy=0.4)  # Unsplash A0Y73H9Xu7Q
frame_a("International", "Orange", "«Международный оранжевый». Сначала это был грунт, но цвет так понравился, что его оставили: мост хорошо видно в тумане.", O + "story-2026-12-31-kviz-4.jpg", ORANGE)
# кадр 5 — праздничный, фото того же завода (правая часть кадра) в огнях
ph = night(sharpen(crop(Image.open(SRC), W, H, fx=0.62, fy=0.5))).convert("RGBA")
c = ph
c.alpha_composite(vgrad(W, H, 0.6, 0.0, NAVY, 0.0, 0.2))
c.alpha_composite(vgrad(W, H, 0.0, 0.94, (8, 10, 22), 0.38, 0.62))
snow(c, 170, seed=9, ymax=960); garland(c, W, 120, 160, 9, seed=5); d = ImageDraw.Draw(c)
text(d, (X - 8, 1180), "2027", fit("2027", UNB, 900, MAXW, 300), WHITE)
text(d, (X, 1300), "С Новым годом!", F(UNB, 72, 800), RED)
para(d, X, 1400, "Спасибо, что были с нами в этом году. Пусть в новом объекты сдаются в срок, а огонь будет только бенгальский.", F(ONE, 42, 500), (225, 228, 238), 56)
logo(c); save(c, O + "story-2026-12-31-kviz-5.jpg")
ims = [Image.open(O + f"story-2026-12-31-kviz-{i}.jpg").resize((432, 768)) for i in range(1, 6)]
s = Image.new("RGB", (442 * 5 - 10, 768), "white")
for i, im in enumerate(ims): s.paste(im, (i * 442, 0))
s.save(O + "storis-31-12-kviz.jpg", quality=85)
print("ok")
