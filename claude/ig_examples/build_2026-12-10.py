import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from ig_render_v2 import *
P = "/home/claude/work/site/ph/"; O = "/home/claude/work/out5/"
N = " "; MAXW = W - 2 * X

def photo_frame(path, photo, place, hook, big, body, fx=0.5, fy=0.5, bigsize=190):
    c = fullbleed(P + photo, fx=fx, fy=fy, darken=0.22)
    c.alpha_composite(vgrad(W, H, 0.85, 0.0, y0=0.0, y1=0.42))
    c.alpha_composite(vgrad(W, H, 0.0, 0.92, y0=0.5, y1=0.86))
    d = ImageDraw.Draw(c)
    text(d, (X, 300), place, F(ONE, 34, 500), (235, 235, 238))
    fh = fit(max(hook, key=len), UNB, 800, MAXW, 86)
    lines(d, X, 420, hook, fh, WHITE, int(fh.size * 1.15))
    text(d, (X - 4, 1330), big, fit(big, UNB, 900, MAXW, bigsize), RED)
    para(d, X, 1420, body, F(ONE, 44, 500), WHITE, 58)
    logo(c); save(c, path)

# ===== G: резервуары =====
c = canvas(INK); d = ImageDraw.Draw(c)
f = fit("покрасить нефтебазу?", UNB, 900, MAXW, 96)
lines(d, X, 360, ["Сколько нужно", "времени, чтобы", "покрасить нефтебазу?"], f, WHITE, int(f.size * 1.15))
yb = band(c, P + "rvs-neftebaza-kyzylorda-g1.webp", 360 + 3 * int(f.size * 1.15) + 20, h=620, fx=0.5)
d = ImageDraw.Draw(c)
para(d, X, yb + 90, "Три нефтебазы — три ответа.", F(ONE, 44, 400), SOFT, 58)
logo(c); save(c, O + "G1.jpg")

c = canvas(RED); d = ImageDraw.Draw(c)
text(d, (X, 330), "Кызылорда · резервуары нефтебазы", F(ONE, 34, 500), (255, 225, 222))
fh = fit("12 848 м² антикоррозии за", UNB, 800, MAXW, 72)
lines(d, X, 450, ["12" + N + "848" + N + "м²", "антикоррозии за"], fh, WHITE, int(fh.size * 1.18))
text(d, (X - 10, 1000), "27", F(UNB, 520, 900), WHITE)
text(d, (X, 1140), "дней", F(UNB, 110, 900), INK)
para(d, X, 1270, "Примерно 476 м² в день. Резервуары сами себя не покрасят.", F(ONE, 46, 500), WHITE, 60)
logo(c); save(c, O + "G2.jpg")

photo_frame(O + "G3.jpg", "sklad-svetlykh-nefteproduktov-g1.webp", "Отеген Батыр · склад светлых нефтепродуктов",
            ["4" + N + "268" + N + "м²", "за 30 дней."], "АНТИКОР ОЙЛ", "Работа на высоте, где каждое движение — в страховке.", fx=0.5, bigsize=150)

# G4 — до/после
c = canvas(INK); d = ImageDraw.Draw(c)
text(d, (X, 300), "Усть-Каменогорск · нефтебаза", F(ONE, 34, 500), (235, 235, 238))
half = 540
a = sharpen(crop(Image.open(P + "neftebaza-rvs-ust-kamenogorsk-g3.webp"), W, half, 0.5, 0.45)).convert("RGBA")
b = sharpen(crop(Image.open(P + "neftebaza-rvs-ust-kamenogorsk-g4.webp"), W, half, 0.5, 0.45)).convert("RGBA")
c.alpha_composite(a, (0, 360)); c.alpha_composite(b, (0, 360 + half + 10))
c.alpha_composite(vgrad(W, H, 0.0, 0.0))
d = ImageDraw.Draw(c)
text(d, (X, 360 + 90), "Так бывает.", F(UNB, 80, 900), WHITE)
text(d, (X, 360 + half + 10 + 90), "Так должно быть.", F(UNB, 80, 900), RED)
para(d, X, 360 + 2 * half + 90, "6" + N + "817" + N + "м², АНТИКОР СПРИНТ.", F(ONE, 42, 500), WHITE, 56)
logo(c); save(c, O + "G4.jpg")

c = canvas(INK); d = ImageDraw.Draw(c)
fz = F(UNB, 70, 800)
y = lines(d, X, 520, ["Резервуары", "не жалуются."], fz, WHITE, 86)
text(d, (X, y + 20), "Но ржавчина", fz, RED); text(d, (X, y + 106), "выдаёт всё.", fz, RED)
yb = band(c, P + "rvs-1000-pavlodar-g2.webp", y + 190, h=470, fx=0.5)
d = ImageDraw.Draw(c)
para(d, X, yb + 90, "8 объектов «Нефть, газ и резервуары» в нашем списке.", F(ONE, 40, 400), SOFT, 54)
logo(c); save(c, O + "G5.jpg")

# ===== H: отопительный сезон =====
c = canvas(INK); d = ImageDraw.Draw(c)
f = fit("Пока вы включаете", UNB, 900, MAXW, 100)
y = lines(d, X, 360, ["Пока вы включаете", "отопление,"], f, WHITE, int(f.size * 1.15))
f2 = fit("мы вспоминаем котельные.", UNB, 900, MAXW, 100)
text(d, (X, y), "мы вспоминаем", f2, RED); text(d, (X, y + int(f2.size * 1.15)), "котельные.", f2, RED)
yb = band(c, P + "kotelnaya-ridder-g1.webp", y + 2 * int(f2.size * 1.15) + 20, h=620, fx=0.5)
d = ImageDraw.Draw(c)
para(d, X, yb + 90, "И ГРЭС. Тёплая серия для холодного декабря.", F(ONE, 44, 400), SOFT, 58)
logo(c); save(c, O + "H1.jpg")

photo_frame(O + "H2.jpg", "kotelnaya-ridder-g2.webp", "Риддер · котельная", ["Котельная", "в Риддере."],
            "57" + N + "785" + N + "м²", "металлоконструкций в огнезащите КЕДР. Один из самых больших объектов в нашем списке.")
photo_frame(O + "H3.jpg", "gres-topar-konstruktsii-g2.webp", "Топар · ГРЭС", ["А это ГРЭС", "в Топаре."],
            "3" + N + "000" + N + "м²", "металлоконструкций под огнезащитой. Высота, краны, масштаб.")
photo_frame(O + "H4.jpg", "gres-topar-kabeli-g1.webp", "Топар · кабели ГРЭС", ["Кабели.", "Много кабелей."],
            "1" + N + "000" + N + "м²", "кабельных трасс в огнезащите КЕДР — чтобы они не стали бикфордовым шнуром.")

c = canvas(RED); d = ImageDraw.Draw(c)
fz = fit("работа энергетиков.", UNB, 900, MAXW, 96)
y = lines(d, X, 700, ["Тепло в домах —", "работа энергетиков."], fz, WHITE, int(fz.size * 1.15))
f3 = F(UNB, 70, 800)
y = lines(d, X, y + 120, ["Чтобы котельная", "не горела —"], f3, INK, int(f3.size * 1.18))
text(d, (X, y), "немного и наша.", f3, INK)
logo(c); save(c, O + "H5.jpg")

# ===== пост 24.12: макро-текстура =====
PW, PH = 1080, 1350
post = sharpen(crop(Image.open("/home/claude/work/src/concrete.jpg"), PW, PH, 0.5, 0.5)).convert("RGBA")
post = Image.alpha_composite(post, Image.new("RGBA", (PW, PH), (0, 0, 0, 70)))
d = ImageDraw.Draw(post)
fb = F(UNB, 92, 900)
lines(d, 72, 520, ["Слой,", "который никто"], fb, WHITE, 104)
text(d, (72, 728), "не увидит.", fb, RED)
para(d, 72, 860, "Без него мастика и рулон отслаиваются. Это битумный праймер.", F(ONE, 40, 500), WHITE, 54, maxw=PW - 144)
lw = 200; lg = LOGO_W.resize((lw, round(LOGO_W.height * lw / LOGO_W.width)), Image.LANCZOS)
post.alpha_composite(lg, (72, PH - 72 - lg.height))
d = ImageDraw.Draw(post)
text(d, (PW - 72, PH - 76), "0,2–0,35 кг/м²", F(UNB, 34, 700), WHITE, anchor="rs")
grain(post.convert("RGB"), 4).save(O + "post-2026-12-24-praimer.jpg", "JPEG", quality=92, optimize=True, progressive=True)

for ser in "GH":
    ims = [Image.open(O + f"{ser}{i}.jpg") for i in range(1, 6)]
    s = Image.new("RGB", (1090 * 5, 1920), "white")
    for i, im in enumerate(ims): s.paste(im, (i * 1090, 0))
    s.resize((s.width // 3, 640)).save(O + f"cmp_{ser}.jpg")
print("ok")
