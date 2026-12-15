import sys, os
sys.path.insert(0, "/home/claude/zenith-analytics/claude")
from ig_render_v2 import *
P = "/home/claude/work/site/ph/"; O = "/home/claude/work/out6/"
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

# ===== I: выходные =====
c = canvas(INK); d = ImageDraw.Draw(c)
f = fit("фитнес, рынок, автосалон.", UNB, 900, MAXW, 96)
y = lines(d, X, 360, ["План на выходные:"], f, WHITE, int(f.size * 1.15))
text(d, (X, y), "фитнес, рынок, автосалон.", f, RED)
yb = band(c, P + "tts-tyan-shan-kenzhekhan-g1.webp", y + 80, h=640, fx=0.5)
d = ImageDraw.Draw(c)
para(d, X, yb + 90, "Везде, кстати, наша огнезащита.", F(ONE, 44, 400), SOFT, 58)
logo(c); save(c, O + "I1.jpg")

photo_frame(O + "I2.jpg", "fitnes-tsentr-royal-club-g2.webp", "Алматы · фитнес-центр Royal Club", ["Утром —", "фитнес."],
            "1 671  м²", "в огнезащите КЕДР. Вы держите планку, каркас держит нагрузку.", fx=0.4, bigsize=165)

c = canvas(RED); d = ImageDraw.Draw(c)
text(d, (X, 330), "Алматы · ТЦ «Тянь-Шань», рынок Кенжехан", F(ONE, 34, 500), (255, 225, 222))
text(d, (X, 470), "Днём — рынок.", fit("Днём — рынок.", UNB, 800, MAXW, 90), WHITE)
fn = fit("18" + N + "234", UNB, 900, MAXW, 300)
text(d, (X - 8, 900), "18" + N + "234", fn, WHITE)
text(d, (X, 1050), "м²", F(UNB, 120, 900), INK)
para(d, X, 1190, "металлоконструкций в огнезащите. Торговаться можно. С огнезащитой — нет.", F(ONE, 46, 500), WHITE, 60)
logo(c); save(c, O + "I3.jpg")

photo_frame(O + "I4.jpg", "lexus-tsentr-g2.webp", "Актобе · Lexus центр", ["Вечером —", "автосалон."],
            "2" + N + "500" + N + "м²", "огнезащиты КЕДР. Машины блестят снаружи, каркас защищён изнутри.", fx=0.6)

c = canvas(INK); d = ImageDraw.Draw(c)
fh = fit("спорткомплекс «Жулдыз-2».", UNB, 800, MAXW, 72)
lines(d, X, 360, ["А в воскресенье —", "спорткомплекс «Жулдыз-2»."], fh, WHITE, int(fh.size * 1.18))
yb = band(c, P + "sportkompleks-zhuldyz-2-g3.webp", 560, h=600, fx=0.5)
d = ImageDraw.Draw(c)
text(d, (X - 4, yb + 170), "9 дней", F(UNB, 140, 900), RED)
para(d, X, yb + 260, "на 2" + N + "559" + N + "м² огнезащиты. Быстрее, чем заканчивается абонемент.", F(ONE, 44, 500), WHITE, 58)
logo(c); save(c, O + "I5.jpg")

# ===== J: итоги =====
c = canvas(INK); d = ImageDraw.Draw(c)
f = fit("все наши объекты.", UNB, 900, MAXW, 100)
y = lines(d, X, 360, ["Мы сложили", "все наши объекты."], f, WHITE, int(f.size * 1.15))
text(d, (X, y), "Получилось много.", f, RED)
yb = band(c, P + "avtozavod-changan-chery-haval-g3.webp", y + 80, h=620, fx=0.4)
d = ImageDraw.Draw(c)
para(d, X, yb + 90, "Конец года — время посчитать.", F(ONE, 44, 400), SOFT, 58)
logo(c); save(c, O + "J1.jpg")

c = canvas(RED); d = ImageDraw.Draw(c)
text(d, (X, 330), "Сумма площадей в разделе «Проекты»", F(ONE, 34, 500), (255, 225, 222))
fn = fit("1" + N + "074" + N + "942", UNB, 900, MAXW, 260)
text(d, (X - 6, 800), "1" + N + "074" + N + "942", fn, WHITE)
text(d, (X, 960), "м²", F(UNB, 130, 900), INK)
para(d, X, 1110, "огнезащиты и антикоррозии. Больше миллиона квадратных метров.", F(ONE, 46, 500), WHITE, 60)
logo(c); save(c, O + "J2.jpg")

photo_frame(O + "J3.jpg", "stadion-7000-mest-g1.webp", "Для масштаба", ["Это примерно"],
            "150 полей", "футбольных. Стадион в Туркестане на фото — тоже наш объект.", fx=0.5, bigsize=170)

c = canvas(INK); d = ImageDraw.Draw(c)
fh = fit("Самый большой год —", UNB, 800, MAXW, 80)
lines(d, X, 360, ["Самый большой год —", "2025-й."], fh, WHITE, int(fh.size * 1.18))
yb = band(c, P + "ustanovka-podgotovki-gaza-kashagan-g2.webp", 600, h=560, fx=0.5)
d = ImageDraw.Draw(c)
text(d, (X - 4, yb + 160), "440" + N + "469" + N + "м²", F(UNB, 120, 900), RED)
para(d, X, yb + 250, "за шесть объектов, среди них автозавод и Кашаган.", F(ONE, 44, 500), WHITE, 58)
logo(c); save(c, O + "J4.jpg")

c = canvas(RED); d = ImageDraw.Draw(c)
fz = fit("С наступающим.", UNB, 900, MAXW, 120)
text(d, (X, 760), "С наступающим.", fz, WHITE)
f3 = F(UNB, 66, 800)
lines(d, X, 960, ["Металлу — покоя.", "Вам — тепла."], f3, INK, 84)
logo(c); save(c, O + "J5.jpg")

for ser in "IJ":
    ims = [Image.open(O + f"{ser}{i}.jpg") for i in range(1, 6)]
    s = Image.new("RGB", (1090 * 5, 1920), "white")
    for i, im in enumerate(ims): s.paste(im, (i * 1090, 0))
    s.resize((s.width // 3, 640)).save(O + f"cmp_{ser}.jpg")
print("ok")
