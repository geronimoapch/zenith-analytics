"""Сторис 06.01 «200 кг» и 08.01 «Форт-Бридж». Запуск: python3 build_2026-12-28.py <репо zenith-site> <папка вывода>.

Мост и заклёпки нарисованы кодом (фото не используются), пропорции моста: башня 110 м, консоль 207 м.
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, ".."))
from ig_render_v2 import *

PROJ = os.path.join(sys.argv[1], "assets", "proj") + "/"
OUT = sys.argv[2].rstrip("/") + "/"
MAXW = W - 2 * X
BRICK = (178, 58, 46)


def title(d, y, items, size=92, colors=None):
    f = fit(max(items, key=lambda s: d.textlength(s, font=F(UNB, 60, 800))), UNB, 800, MAXW, size)
    lh = round(f.size * 1.2)
    for i, s in enumerate(items):
        text(d, (X - 3, y + i * lh), s, f, colors[i] if colors else WHITE)
    return y + len(items) * lh


def big(d, y, s, fill, size=300):
    text(d, (X - 8, y), s, fit(s, UNB, 900, MAXW, size), fill)


def body(d, y, s, fill=WHITE, size=46):
    return para(d, X, y, s, F(ONE, size, 500), fill, round(size * 1.36))


def small(d, y, s, fill=SOFT):
    text(d, (X, y), s, F(ONE, 34, 500), fill)


def bridge(c, tower_x, water, m, color, reflect=True):
    """Консоль Форт-Бриджа сбоку: tower_x — ось башни, water — уровень воды, m — пикселей в метре."""
    S = 2
    layer = Image.new("RGBA", (W * S, H * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)

    def seg(a, b, w):
        d.line([((tower_x + a[0] * m) * S, (water - a[1] * m) * S), ((tower_x + b[0] * m) * S, (water - b[1] * m) * S)],
               fill=color + (255,), width=max(2, round(w * m * S)))

    def cantilever(cx):
        half, arm, n = 22, 207, 6
        for s in (-1, 1):
            def top(t): return (cx + s * (half + arm * t), 110 - 48 * t)
            def bot(t): return (cx + s * (half + arm * t), 6 + 40 * (1 - (1 - t) ** 1.9))
            seg((cx + s * half, 6), (cx + s * half, 110), 3.6)
            ts = [1 - (1 - i / n) ** 1.25 for i in range(n + 1)]
            for i in range(24):
                seg(bot(i / 24), bot((i + 1) / 24), 3.6)
            seg(top(0), top(1), 2.4)
            for a, b in zip(ts, ts[1:]):
                seg(top(a), bot(b), 1.5)
                seg(bot(a), top(b), 2.3)
            seg(top(1), bot(1), 2)
            # подвесной пролёт до соседней консоли
            x0, x1 = half + arm, half + arm + 107
            pts = [(x0 + (x1 - x0) * i / 8, 46 + 18 * (1 - (2 * i / 8 - 1) ** 2) + 5) for i in range(9)]
            for p, q in zip(pts, pts[1:]):
                seg((cx + s * p[0], p[1]), (cx + s * q[0], q[1]), 1.8)
            for i in range(8):
                p, q = pts[i], pts[i + 1]
                a, b = ((p[0], 46), q) if i % 2 == 0 else (p, (q[0], 46))
                seg((cx + s * a[0], a[1]), (cx + s * b[0], b[1]), 1.1)
            # гранитная опора
            d.rectangle([(tower_x + (cx + s * half - 8) * m) * S, (water - 7 * m) * S,
                         (tower_x + (cx + s * half + 8) * m) * S, water * S], fill=(58, 52, 60, 255))
        seg((cx - half, 110), (cx + half, 110), 3)
        seg((cx - half, 6), (cx + half, 110), 2.2)
        seg((cx + half, 6), (cx - half, 110), 2.2)

    for k in (-1, 0, 1):
        cantilever(k * (2 * (22 + 207) + 107))
    seg((-900, 46), (900, 46), 3)
    layer = layer.resize((W, H), Image.LANCZOS)
    if reflect:
        h = min(water, H - water)
        r = layer.crop((0, water - h, W, water)).transpose(Image.FLIP_TOP_BOTTOM).filter(ImageFilter.GaussianBlur(5))
        r.putalpha(r.getchannel("A").point(lambda v: round(v * 0.28)))
        c.alpha_composite(r, (0, water))
    c.alpha_composite(layer)


def dusk(water):
    """Вечернее небо и вода."""
    y = np.arange(H)[:, None]
    stops = [0, water * 0.55, water, water + 1, H]
    cols = [(14, 16, 30), (44, 34, 58), (214, 120, 84), (92, 56, 66), (14, 14, 22)]
    a = np.stack([np.interp(y[:, 0], stops, [c[i] for c in cols]) for i in range(3)], -1)
    return Image.fromarray(np.repeat(a[:, None], W, 1).astype(np.uint8), "RGB").convert("RGBA")


def rivets(c, y0, h):
    """Клёпаный стальной лист крупно."""
    S = 2
    im = Image.new("RGB", (W * S, h * S), BRICK)
    d = ImageDraw.Draw(im)
    d.rectangle([0, h * S * 0.36, W * S, h * S * 0.64], fill=(160, 48, 38))
    for y in (0.36, 0.64):
        d.line([0, h * S * y, W * S, h * S * y], fill=(92, 24, 20), width=10)
    r = 34 * S
    for row, fy in enumerate((0.1, 0.26, 0.42, 0.58, 0.74, 0.9)):
        for i in range(-1, 9):
            cx, cy = (i * 135 + (67 if row % 2 else 0) + 34) * S, fy * h * S
            d.ellipse([cx - r + 10, cy - r + 14, cx + r + 10, cy + r + 14], fill=(104, 28, 24))
            for k in range(12):
                t = k / 11
                q = r * (1 - t * 0.86)
                col = tuple(round(a + (b - a) * t) for a, b in zip((150, 44, 36), (232, 112, 92)))
                o = r * 0.3 * t
                d.ellipse([cx - o - q, cy - o - q, cx - o + q, cy - o + q], fill=col)
    im = grain(im.resize((W, h), Image.LANCZOS), 9)
    c.alpha_composite(im.convert("RGBA"), (0, y0))


# ---- 06.01 «200 кг: на сколько хватит?»
N = OUT + "story-2027-01-06-200kg-%d.jpg"

c = fullbleed(PROJ + "nurkazganskaya-fabrika/g2.webp", darken=0.15)
c.alpha_composite(vgrad(W, H, 0.45, 0.95, y0=0.2, y1=0.62))
d = ImageDraw.Draw(c)
big(d, 1010, "200 кг", RED)
y = title(d, 1140, ["На сколько метров", "этого хватит?"], 76)
body(d, y + 30, "Загадайте число. Ответов будет три, и все разные.", SOFT)
logo(c)
save(c, N % 1)

c = canvas(RED)
d = ImageDraw.Draw(c)
small(d, 400, "Топпинг, упрочнение бетонного пола", WHITE)
big(d, 720, "25–50", WHITE)
text(d, (X, 850), "м²", F(UNB, 100, 800), INK)
body(d, 1010, "Восемь мешков втирают в свежий бетон, по 4–8 кг на каждый метр. Чем больше ездит техники, тем больше мешков.")
logo(c)
save(c, N % 2)

c = canvas(INK)
d = ImageDraw.Draw(c)
y = title(d, 400, ["Тоже пол,", "но пропитка."], 88)
yb = band(c, PROJ + "industrialno-logisticheskiy-kompleks-almaty/g2.webp", 570)
small(d, yb + 50, "На фото: логистический комплекс в Алматы")
text(d, (X - 5, yb + 200), "1 000–1 300 м²", fit("1 000–1 300 м²", UNB, 900, MAXW, 200), RED)
body(d, yb + 290, "в один слой, Полипласт Грунт-УР. Вес тот же, а площадь больше минимум в 20 раз.", size=42)
logo(c)
save(c, N % 3)

c = fullbleed(PROJ + "nurkazganskaya-fabrika/g1.webp", fx=0.35, darken=0.1)
c.alpha_composite(vgrad(W, H, 0.82, 0.0, y0=0.14, y1=0.46))
c.alpha_composite(vgrad(W, H, 0.0, 0.95, y0=0.4, y1=0.64))
d = ImageDraw.Draw(c)
title(d, 390, ["А если красим", "металл?"], 88)
text(d, (X - 5, 1210), "800–1 300 м²", fit("800–1 300 м²", UNB, 900, MAXW, 200), RED)
body(d, 1300, "в один слой, грунт-эмаль АНТИКОР СПРИНТ. Но слоёв нужно два-три, так что смело делите.")
logo(c)
save(c, N % 4)

c = canvas(RED)
d = ImageDraw.Draw(c)
y = title(d, 620, ["200 кг —", "это и 25 м²,", "и 1 300 м²."], 110)
y = title(d, y + 60, ["Смотрите не на вес,", "а на расход."], 72, [INK, INK])
body(d, y + 40, "Он указан в паспорте на каждый материал, в граммах или килограммах на квадратный метр.")
logo(c)
save(c, N % 5)

# ---- 08.01 «Мост, который красили вечно»
N = OUT + "story-2027-01-08-most-%d.jpg"

c = dusk(1290)
bridge(c, 700, 1290, 3.6, (150, 40, 36))
d = ImageDraw.Draw(c)
title(d, 420, ["Мост,", "который", "красили вечно."], 120, [WHITE, WHITE, RED])
body(d, 1450, "Форт-Бридж, Шотландия, 1890 год.")
logo(c)
save(c, N % 1)

c = canvas(RED)
d = ImageDraw.Draw(c)
y = title(d, 560, ["«Это как красить", "Форт-Бридж»"], 100)
y = body(d, y + 60, "Так британцы говорят о работе, у которой нет конца.", size=50)
body(d, y + 40, "Мост огромный. Считалось, что пока докрасишь до одного края, пора начинать с другого.", size=50)
logo(c)
save(c, N % 2)

c = canvas(INK)
rivets(c, 560, 520)
d = ImageDraw.Draw(c)
title(d, 390, ["6,5 миллиона", "заклёпок."], 100, [RED, WHITE])
body(d, 1180, "И каждую красили вручную. Когда мост ремонтировали, в нём нашли закрашенные монеты. Похоже, маляры оставляли их на память.")
logo(c)
save(c, N % 3)

c = dusk(1010)
c.alpha_composite(Image.new("RGBA", (W, H), (8, 8, 16, 90)))
bridge(c, 230, 1010, 2.6, (150, 40, 36))
d = ImageDraw.Draw(c)
title(d, 400, ["9 декабря 2011", "докрасили."], 100, [RED, WHITE])
body(d, 1180, "Старую краску сняли абразивом до стали и нанесли эпоксидную систему в три слоя, похожую на защиту морских нефтяных платформ. Она рассчитана на 25 лет.")
logo(c)
save(c, N % 4)

c = canvas(INK)
d = ImageDraw.Draw(c)
title(d, 390, ["230 000 м²", "стали на мосту."], 92)
yb = band(c, PROJ + "avtozavod-changan-chery-haval/g3.webp", 540)
text(d, (X - 5, yb + 170), "283 661 м²", fit("283 661 м²", UNB, 900, MAXW, 200), RED)
body(d, yb + 260, "на нашем объекте, автозаводе CHANGAN, CHERY, HAVAL. Справились за 16 месяцев, а не за век.", size=42)
logo(c)
save(c, N % 5)
