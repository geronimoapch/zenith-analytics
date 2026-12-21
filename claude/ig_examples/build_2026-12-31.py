import sys, math, random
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
def snow(c, n, seed=1):
    rnd = random.Random(seed); d = ImageDraw.Draw(c)
    for _ in range(n):
        x, y, r = rnd.uniform(0, c.width), rnd.uniform(0, c.height), rnd.choice([2, 2, 3, 4])
        d.ellipse((x - r, y - r, x + r, y + r), fill=(255, 255, 255, rnd.randint(60, 160)))
def putlogo(c, x, y, w=200):
    l = LOGO_W.resize((w, round(LOGO_W.height * w / LOGO_W.width)), Image.LANCZOS); c.alpha_composite(l, (x, y - l.height))

# ---- пост 31.12 «Гирлянда»
c = Image.new("RGBA", (PW, PH), NAVY + (255,)); snow(c, 160); garland(c, PW, 60, 120, 11)
d = ImageDraw.Draw(c)
text(d, (M - 8, 640), "2027", fit("2027", UNB, 900, PW - 2 * M, 300), WHITE)
text(d, (M, 760), "С Новым годом!", F(UNB, 64, 800), RED)
lines(d, M, 900, ["Металлу — без ржавчины.", "Полам — без пыли.", "Кровлям — без протечек.", "Огню — только бенгальский."], F(ONE, 44, 500), (220, 224, 235), 62)
putlogo(c, M, PH - M)
grain(c.convert("RGB"), 4).save(O + "2026-12-31-novyj-god.jpg", "JPEG", quality=92, optimize=True, progressive=True)

# ---- сторис 31.12 квиз
def frame_q(n, q, hint, path, bg=INK):
    c = canvas(bg); snow(c, 90, seed=n); d = ImageDraw.Draw(c)
    text(d, (X, 330), f"Новогодний квиз · вопрос {n}", F(ONE, 36, 500), SOFT)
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
frame_q(1, ["Сколько краски уходит", "на одну покраску", "Эйфелевой башни?"], "Ответ — на следующем кадре. Загадайте число.", O + "story-2026-12-31-kviz-1.jpg")
frame_a("60 тонн", "раз в 7 лет", "Столько уходит на один слой. Для сравнения: это 300 наших минимальных заказов по 200 кг.", O + "story-2026-12-31-kviz-2.jpg", RED)
frame_q(2, ["Какого цвета", "мост Золотые Ворота", "в Сан-Франциско?"], "Подсказка: не золотого и не красного.", O + "story-2026-12-31-kviz-3.jpg")
frame_a("International", "Orange", "«Международный оранжевый». Сначала это был грунт, но цвет так понравился, что его оставили: мост хорошо видно в тумане.", O + "story-2026-12-31-kviz-4.jpg", ORANGE)
c = canvas(NAVY); snow(c, 220, seed=9); garland(c, W, 120, 160, 9, seed=5); d = ImageDraw.Draw(c)
text(d, (X - 8, 900), "2027", fit("2027", UNB, 900, MAXW, 300), WHITE)
text(d, (X, 1030), "С Новым годом!", F(UNB, 72, 800), RED)
para(d, X, 1160, "Спасибо, что были с нами в этом году. Пусть в новом объекты сдаются в срок, а огонь будет только бенгальский.", F(ONE, 44, 500), (220, 224, 235), 60)
logo(c); save(c, O + "story-2026-12-31-kviz-5.jpg")
ims = [Image.open(O + f"story-2026-12-31-kviz-{i}.jpg").resize((432, 768)) for i in range(1, 6)]
s = Image.new("RGB", (442 * 5 - 10, 768), "white")
for i, im in enumerate(ims): s.paste(im, (i * 442, 0))
s.save(O + "storis-31-12-kviz.jpg", quality=85)
print("ok")
