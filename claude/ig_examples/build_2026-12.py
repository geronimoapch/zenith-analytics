import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from ig_render_v2 import *
# Фото объектов скачать с сайта в папку P: curl https://zenith-invest.kz/assets/proj/<slug>/gN.webp

P = "/home/claude/work/site/ph/"
O = "/home/claude/work/out2/"
import os
os.makedirs(O, exist_ok=True)
N = " "
MAXW = W - 2 * X

# ===================== СЕРИЯ A: «Вы точно здесь были» =====================
# A1 — обложка: чёрный фон, фото-лента вокзала, огромный текст
c = canvas(INK)
d = ImageDraw.Draw(c)
f = fit("нашем объекте", UNB, 900, MAXW, 110)
y = 360
y = lines(d, X, y, ["Вы точно", "бывали на"], f, WHITE, int(f.size * 1.12))
text(d, (X, y), "нашем объекте", f, RED)
yb = band(c, P + "zhd-vokzal-nurly-zhol-g1.webp", y + 70, h=760, fx=0.55)
d = ImageDraw.Draw(c)
para(d, X, yb + 90, "Даже если ни разу об этом не задумывались.", F(ONE, 44, 400), SOFT, 58)
logo(c)
save(c, O + "A1.jpg")

# A2 — «Нурлы Жол», фото во весь кадр
c = fullbleed(P + "zhd-vokzal-nurly-zhol-g4.webp", fx=0.42, darken=0.25)
c.alpha_composite(vgrad(W, H, 0.75, 0.0, y0=0.0, y1=0.38))
c.alpha_composite(vgrad(W, H, 0.0, 0.92, y0=0.45, y1=0.86))
d = ImageDraw.Draw(c)
text(d, (X, 300), "Астана · ЖД вокзал «Нурлы Жол»", F(ONE, 34, 500), (235, 235, 238))
fh = fit("и смотрели", UNB, 800, MAXW, 84)
lines(d, X, 410, ["Ждали поезд", "и смотрели", "в потолок?"], fh, WHITE, int(fh.size * 1.15))
fn = fit("1" + N + "000" + N + "м²", UNB, 900, MAXW, 190)
text(d, (X - 4, 1330), "1" + N + "000" + N + "м²", fn, RED)
para(d, X, 1420, "воздуховодов над вами — в нашей огнезащите КЕДР-МЕТ-КО.", F(ONE, 44, 500), WHITE, 58)
logo(c)
save(c, O + "A2.jpg")

# A3 — «Леруа Мерлен», красный кадр
c = canvas(RED)
d = ImageDraw.Draw(c)
text(d, (X, 330), "Алматы · гипермаркет «Леруа Мерлен»", F(ONE, 34, 500), (255, 225, 222))
fh = fit("выбирали ламинат,", UNB, 800, MAXW, 76)
lines(d, X, 450, ["Пока вы", "выбирали ламинат,"], fh, WHITE, int(fh.size * 1.18))
fn = fit("19" + N + "700", UNB, 900, MAXW, 300)
text(d, (X - 8, 900), "19" + N + "700", fn, WHITE)
fm = F(UNB, 120, 900)
text(d, (X, 1050), "м²", fm, INK)
para(d, X, 1190, "металлоконструкций над головой были в нашей огнезащите.", F(ONE, 46, 500), WHITE, 60)
para(d, X, 1400, "Наверх в магазинах обычно не смотрят. А зря.", F(ONE, 40, 400), (255, 225, 222), 54)
logo(c)
save(c, O + "A3.jpg")

# A4 — Almaty Towers: размытый фон + чёткая лента
c = blurred_bg(P + "biznes-tsentr-almaty-towers-g2.webp", darken=0.5)
d = ImageDraw.Draw(c)
fh = fit("в Almaty Towers?", UNB, 800, MAXW, 76)
lines(d, X, 360, ["Работаете", "в Almaty Towers?"], fh, WHITE, int(fh.size * 1.18))
yb = band(c, P + "biznes-tsentr-almaty-towers-g2.webp", 520, h=660, fx=0.5, fy=0.45)
d = ImageDraw.Draw(c)
fn = F(UNB, 132, 900)
text(d, (X - 4, yb + 170), "2" + N + "500" + N + "м²", fn, RED)
para(d, X, yb + 260, "металлоконструкций в огнезащите. Можно спокойно допивать кофе.", F(ONE, 44, 500), WHITE, 58)
logo(c)
save(c, O + "A4.jpg")

# A5 — финал: чёрный, огромная цифра
c = canvas(INK)
d = ImageDraw.Draw(c)
f74 = F(UNB, 560, 900)
text(d, (X - 30, 860), "74", f74, RED)
text(d, (X, 1000), "объекта", F(UNB, 110, 900), WHITE)
para(d, X, 1110, "от Кашагана до Риддера, от вокзала до металлургического комбината.", F(ONE, 44, 400), SOFT, 58)
fz = F(UNB, 52, 700)
y = 1340
y = lines(d, X, y, ["Хорошую огнезащиту", "никто не замечает."], fz, WHITE, 66)
text(d, (X, y), "В этом и смысл.", fz, RED)
logo(c)
save(c, O + "A5.jpg")

# ===================== СЕРИЯ B: «283 661 м²» =====================
# B1 — обложка: огромная цифра + аэрофото завода
c = canvas(INK)
d = ImageDraw.Draw(c)
text(d, (X, 330), "Один объект:", F(ONE, 44, 500), SOFT)
fn = fit("283" + N + "661" + N + "м²", UNB, 900, MAXW, 150)
text(d, (X - 4, 330 + 40 + fn.size), "283" + N + "661" + N + "м²", fn, WHITE)
yb = band(c, P + "avtozavod-changan-chery-haval-g3.webp", 600, h=620, fx=0.4)
d = ImageDraw.Draw(c)
para(d, X, yb + 80, "Мультибрендовый автозавод CHANGAN, CHERY, HAVAL. Алматы, 2025. Антикоррозия и огнезащита.", F(ONE, 38, 400), SOFT, 52)
text(d, (X, yb + 280), "Сколько это вообще?", F(UNB, 58, 800), RED)
logo(c)
save(c, O + "B1.jpg")

# B2 — красный: 40 футбольных полей
c = canvas(RED)
d = ImageDraw.Draw(c)
text(d, (X, 420), "Это почти", F(UNB, 84, 800), WHITE)
f40 = fit("40", UNB, 900, W - 2 * 50, 700)
text(d, (50, 1080), "40", f40, WHITE)
fl = fit("футбольных полей", UNB, 900, MAXW, 100)
text(d, (X, 1230), "футбольных полей", fl, INK)
para(d, X, 1340, "Считали по стандартному полю 105 × 68 м. Трибуны не считали.", F(ONE, 38, 500), (255, 228, 225), 52)
logo(c)
save(c, O + "B2.jpg")

# B3 — фото каркаса: 16 месяцев
c = fullbleed(P + "avtozavod-changan-chery-haval-g1.webp", fx=0.35, darken=0.32)
c.alpha_composite(vgrad(W, H, 0.85, 0.0, y0=0.0, y1=0.45))
c.alpha_composite(vgrad(W, H, 0.0, 0.9, y0=0.55, y1=0.88))
d = ImageDraw.Draw(c)
text(d, (X - 20, 700), "16", F(UNB, 460, 900), WHITE)
text(d, (X, 880), "месяцев", F(UNB, 110, 900), RED)
para(d, X, 1300, "Это примерно 580 м² в день. Если честно делить на все дни — с выходными и праздниками.", F(ONE, 44, 500), WHITE, 58)
text(d, (X, 1540), "Материалы: EPANOL ОйлХим, ХВ-124", F(ONE, 32, 400), SOFT)
logo(c, y=1610)
save(c, O + "B3.jpg")

# B4 — финал: самый большой объект, второй — Qarmet
c = canvas(INK)
d = ImageDraw.Draw(c)
fh = fit("большой объект", UNB, 800, MAXW, 80)
lines(d, X, 360, ["И это самый", "большой объект", "в нашем списке."], fh, WHITE, int(fh.size * 1.18))
yb = band(c, P + "metallurgicheskii-kombinat-qarmet-g2.webp", 640, h=560, fx=0.5)
d = ImageDraw.Draw(c)
text(d, (X, yb + 90), "На втором месте — Qarmet, Темиртау:", F(ONE, 40, 500), SOFT)
text(d, (X - 4, yb + 215), "117" + N + "627" + N + "м²", F(UNB, 112, 900), RED)
text(d, (X, yb + 300), "Тоже ничего так.", F(ONE, 40, 400), SOFT)
logo(c)
save(c, O + "B4.jpg")

# ===================== ПОСТ: стадион, «небо» сверху =====================
PW, PH = 1080, 1350
ph = Image.open(P + "stadion-7000-mest-g1.webp").convert("RGB")
ph = ph.resize((PW, round(ph.height * PW / ph.width)), Image.LANCZOS)
ph = sharpen(ph)
arr = np.array(ph).astype(float)
top = arr[:6].mean(axis=(0, 1))
ext_h = PH - ph.height
yy = np.linspace(0, 1, ext_h)[:, None, None]
dark = top * 0.62
ext = dark * (1 - yy) + top * yy
ext = np.repeat(ext, PW, axis=1)
post = np.zeros((PH, PW, 3))
post[:ext_h] = ext
post[ext_h:] = arr
# мягкий шов
for i in range(40):
    a = i / 40
    post[ext_h + i] = post[ext_h + i] * a + top * (1 - a)
post = Image.fromarray(np.clip(post, 0, 255).astype(np.uint8)).convert("RGBA")
post.alpha_composite(vgrad(PW, PH, 0.0, 0.55, y0=0.80, y1=1.0))
d = ImageDraw.Draw(post)
fh = F(UNB, 84, 800)
y = 210
text(d, (72, y), "7" + N + "000 мест.", fh, WHITE)
text(d, (72, y + 104), "7" + N + "600" + N + "м²", fh, RED)
text(d, (72, y + 208), "антикоррозии.", fh, WHITE)
text(d, (72, y + 290), "Стадион в Туркестане · 2020", F(ONE, 34, 500), (225, 228, 235))
lw = 230
lg = LOGO_W.resize((lw, round(LOGO_W.height * lw / LOGO_W.width)), Image.LANCZOS)
post.alpha_composite(lg, (PW - 72 - lw, PH - 72 - lg.height))
img = grain(post.convert("RGB"), 3)
img.save(O + "post-2026-12-15-stadion-turkestan.jpg", "JPEG", quality=92, optimize=True, progressive=True)

# превью
for ser, n in (("A", 5), ("B", 4)):
    ims = [Image.open(O + f"{ser}{i}.jpg") for i in range(1, n + 1)]
    s = Image.new("RGB", (1090 * n, 1920), "white")
    for i, im in enumerate(ims):
        s.paste(im, (i * 1090, 0))
    s.resize((s.width // 3, 640)).save(O + f"cmp_{ser}.jpg")
print("ok")
