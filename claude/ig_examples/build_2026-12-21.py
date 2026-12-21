import sys
sys.path.insert(0, "/home/claude/zenith-analytics/claude")
from ig_render_v2 import *
from ig_render_v2 import LOGO_W, LOGO_D
P = "/home/claude/work/site/ph/"; O = "/home/claude/work/out8/"; N = "\u00a0"; MAXW = W - 2 * X
PW, PH = 1080, 1350; M = 72
def putlogo(c, lg, x, y, w=200):
    l = lg.resize((w, round(lg.height * w / lg.width)), Image.LANCZOS); c.alpha_composite(l, (x, y - l.height))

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

# ===== K: 31 декабря =====
c = canvas(INK); d = ImageDraw.Draw(c)
f = fit("который знает каждый.", UNB, 900, MAXW, 96)
y = lines(d, X, 360, ["31 декабря.", "Маршрут,"], f, WHITE, int(f.size * 1.15))
text(d, (X, y), "который знает каждый.", f, RED)
yb = band(c, P + "tts-anvar-astana-g1.webp", y + 80, h=640, fx=0.5)
d = ImageDraw.Draw(c)
para(d, X, yb + 90, "Мы проверили: на этом маршруте полно наших объектов.", F(ONE, 44, 400), SOFT, 58)
logo(c); save(c, O + "K1.jpg")

photo_frame(O + "K2.jpg", "tts-anvar-astana-g2.webp", "Астана · ТЦ «Анвар»", ["Первым делом —", "за мандаринами."],
            "4 500 м²", "огнезащиты КЕДР. А «Анваров» в нашем списке четыре: ещё Актау, Актобе и Атырау.", fx=0.5)

c = canvas(RED); d = ImageDraw.Draw(c)
text(d, (X, 330), "Актобе · торговый дом в Жанаконысе", F(ONE, 34, 500), (255, 225, 222))
text(d, (X, 470), "Потом — за подарками.", fit("Потом — за подарками.", UNB, 800, MAXW, 80), WHITE)
text(d, (X - 8, 900), "11 573", fit("11 573", UNB, 900, MAXW, 300), WHITE)
text(d, (X, 1050), "м²", F(UNB, 120, 900), INK)
para(d, X, 1190, "огнезащиты за 2 месяца. Подарки некоторые выбирают дольше.", F(ONE, 46, 500), WHITE, 60)
logo(c); save(c, O + "K3.jpg")

photo_frame(O + "K4.jpg", "azs-almalybak-g4.webp", "Алматы · АЗС в Алмалыбаке", ["Заправиться —", "и в гости."],
            "2 000 м²", "огнезащиты КЕДР-АС, той, что для улицы. Мороз ей не помеха, в отличие от пробок.", fx=0.5)

c = canvas(INK); d = ImageDraw.Draw(c)
fh = fit("гостиница в Туркестане.", UNB, 800, MAXW, 72)
lines(d, X, 360, ["Гости приехали надолго?", "Есть и гостиница", "в Туркестане."], fh, WHITE, int(fh.size * 1.18))
yb = band(c, P + "hampton-by-hilton-turkestan-g4.webp", 640, h=560, fx=0.5)
d = ImageDraw.Draw(c)
text(d, (X - 4, yb + 160), "1 208 м²", F(UNB, 120, 900), RED)
para(d, X, yb + 250, "Hampton by Hilton. Бегайте 31-го спокойно: каркасы постоят.", F(ONE, 44, 500), WHITE, 58)
logo(c); save(c, O + "K5.jpg")

ims = [Image.open(O + f"K{i}.jpg") for i in range(1, 6)]
s = Image.new("RGB", (1090 * 5, 1920), "white")
for i, im in enumerate(ims): s.paste(im, (i * 1090, 0))
s.resize((s.width // 3, 640)).save(O + "cmp_K.jpg")

# ===== пост 05.01: три цифры =====
GR = (26, 26, 29)
c = Image.new("RGBA", (PW, PH), GR + (255,)); d = ImageDraw.Draw(c)
lines(d, M, 170, ["Новый пол на складе.", "Когда можно заезжать?"], F(UNB, 52, 800), WHITE, 66)
rows = [("12 ч", "ходить", WHITE), ("3 суток", "погрузчики и тележки", WHITE), ("7 суток", "кислоты, щёлочи, бензин", RED)]
y = 470
for big, lab, col in rows:
    text(d, (M - 4, y + 120), big, F(UNB, 128, 900), col)
    text(d, (M, y + 180), lab, F(ONE, 38, 500), SOFT)
    y += 250
putlogo(c, LOGO_W, M, PH - M)
text(d, (PW - M, PH - M - 6), "Полипласт 85", F(UNB, 30, 700), SOFT, anchor="rs")
grain(c.convert("RGB"), 4).save(O + "post-2027-01-05-pu-emal-pola.jpg", "JPEG", quality=92, optimize=True, progressive=True)

# ===== пост 07.01: половина =====
c = Image.new("RGBA", (PW, PH), (255, 255, 255, 255))
top = sharpen(crop(Image.open("/home/claude/work/roof.jpg"), PW, 760, 0.45, 0.55)).convert("RGBA")
c.alpha_composite(top, (0, 0))
d = ImageDraw.Draw(c)
text(d, (M - 6, 990), "70 %", F(UNB, 200, 900), RED)
lines(d, M, 1080, ["солнца отражает белая", "кровля Aqua Elast 7SU."], F(UNB, 44, 800), INK, 56)
para(d, M, 1210, "Летом крыша склада греется меньше. Ремонт — по теплу, планировать — сейчас.", F(ONE, 30, 500), (90, 90, 96), 40, maxw=PW - 2 * M - 230)
putlogo(c, LOGO_D, PW - M - 200, PH - M)
grain(c.convert("RGB"), 3).save(O + "post-2027-01-07-belaya-krovlya.jpg", "JPEG", quality=92, optimize=True, progressive=True)
a = Image.open(O + "post-2027-01-05-pu-emal-pola.jpg"); b = Image.open(O + "post-2027-01-07-belaya-krovlya.jpg")
s = Image.new("RGB", (2170, 1350), "white"); s.paste(a, (0, 0)); s.paste(b, (1090, 0)); s.resize((1085, 675)).save(O + "cmp_posts.jpg")
print("ok")
