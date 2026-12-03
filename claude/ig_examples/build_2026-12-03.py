import sys
import os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from ig_render_v2 import *
P = "/home/claude/work/site/ph/"
O = "/home/claude/work/out3/"
N = " "
MAXW = W - 2 * X

# C1 — обложка: чёрный, огромный текст, лента с кранами
c = canvas(INK); d = ImageDraw.Draw(c)
f = fit("неожиданные", UNB, 900, MAXW, 120)
y = 360
y = lines(d, X, y, ["Самые"], f, WHITE, int(f.size * 1.12))
text(d, (X, y), "неожиданные", f, RED); y += int(f.size * 1.12)
y = lines(d, X, y, ["объекты"], f, WHITE, int(f.size * 1.12))
yb = band(c, P + "tri-bashennykh-krana-g1.webp", y + 40, h=640, fx=0.5)
d = ImageDraw.Draw(c)
para(d, X, yb + 90, "Скучных среди 74 нет. Но эти — особенные.", F(ONE, 44, 400), SOFT, 58)
logo(c); save(c, O + "C1.jpg")

# C2 — пожарное депо, фото во весь кадр
c = fullbleed(P + "pozharnoe-depo-g2.webp", fx=0.45, darken=0.2)
c.alpha_composite(vgrad(W, H, 0.8, 0.0, y0=0.0, y1=0.42))
c.alpha_composite(vgrad(W, H, 0.0, 0.92, y0=0.5, y1=0.86))
d = ImageDraw.Draw(c)
text(d, (X, 300), "Алматы · пожарное депо", F(ONE, 34, 500), (235, 235, 238))
fh = fit("для пожарных.", UNB, 800, MAXW, 90)
lines(d, X, 420, ["Огнезащита —", "для пожарных."], fh, WHITE, int(fh.size * 1.15))
text(d, (X - 4, 1330), "1" + N + "200" + N + "м²", fit("1 200 м²", UNB, 900, MAXW, 190), RED)
para(d, X, 1420, "металлоконструкций депо — в нашей огнезащите КЕДР. Тот редкий случай, когда сапожник с сапогами.", F(ONE, 44, 500), WHITE, 58)
logo(c); save(c, O + "C2.jpg")

# C3 — завод взрывчатки, красный кадр
c = canvas(RED); d = ImageDraw.Draw(c)
text(d, (X, 330), "Караганда · завод промышленных взрывчатых веществ", F(ONE, 32, 500), (255, 225, 222))
fh = fit("на заводе взрывчатки.", UNB, 800, MAXW, 72)
lines(d, X, 450, ["Антикоррозия", "на заводе взрывчатки."], fh, WHITE, int(fh.size * 1.18))
text(d, (X - 10, 950), "6", F(UNB, 520, 900), WHITE)
text(d, (X, 1090), "месяцев", F(UNB, 110, 900), INK)
para(d, X, 1220, "и 3" + N + "572" + N + "м². Без спешки и без сюрпризов — на таком объекте иначе нельзя.", F(ONE, 46, 500), WHITE, 60)
logo(c); save(c, O + "C3.jpg")

# C4 — три башенных крана, фото
c = fullbleed(P + "tri-bashennykh-krana-g4.webp", fx=0.62, darken=0.2)
c.alpha_composite(vgrad(W, H, 0.8, 0.0, y0=0.0, y1=0.4))
c.alpha_composite(vgrad(W, H, 0.0, 0.92, y0=0.5, y1=0.86))
d = ImageDraw.Draw(c)
text(d, (X, 300), "Алматы · башенные краны", F(ONE, 34, 500), (235, 235, 238))
fh = fit("башенные краны.", UNB, 800, MAXW, 84)
lines(d, X, 420, ["Красили", "башенные краны."], fh, WHITE, int(fh.size * 1.15))
text(d, (X - 4, 1330), "Все три.", F(UNB, 150, 900), RED)
para(d, X, 1420, "1" + N + "492" + N + "м² антикоррозии там, где главный прораб — ветер.", F(ONE, 44, 500), WHITE, 58)
logo(c); save(c, O + "C4.jpg")

# C5 — драмтеатр, финал
c = canvas(INK); d = ImageDraw.Draw(c)
fh = fit("покрасили театр.", UNB, 800, MAXW, 82)
lines(d, X, 360, ["А в Туркестане", "покрасили театр."], fh, WHITE, int(fh.size * 1.18))
text(d, (X, 360 + 2 * int(fh.size * 1.18)), "В чёрный.", fh, RED)
yb = band(c, P + "dramaticheskii-teatr-g2.webp", 700, h=600, fx=0.5)
d = ImageDraw.Draw(c)
para(d, X, yb + 90, "5" + N + "000" + N + "м² бетона, эмаль ХВ-124, RAL" + N + "9005.", F(ONE, 42, 500), SOFT, 56)
text(d, (X, yb + 230), "Драма требует.", F(UNB, 66, 800), WHITE)
logo(c); save(c, O + "C5.jpg")

# ПОСТ 17.12 — красный типографический
PW, PH = 1080, 1350
post = Image.new("RGBA", (PW, PH), RED + (255,))
d = ImageDraw.Draw(post)
ft = F(UNB, 58, 800)
lines(d, 72, 170, ["Топпинг", "на 1" + N + "000" + N + "м² пола —"], ft, WHITE, 72)
text(d, (40, 860), "320", fit("320", UNB, 900, PW - 80, 560), WHITE)
text(d, (72, 1000), "мешков", F(UNB, 104, 900), INK)
para(d, 72, 1090, "по 25 кг, если по полу каждый день ездит техника. Если нет — хватит 160.", F(ONE, 34, 500), (255, 232, 230), 46, maxw=PW - 144)
lw = 210
lg = LOGO_W.resize((lw, round(LOGO_W.height * lw / LOGO_W.width)), Image.LANCZOS)
post.alpha_composite(lg, (PW - 72 - lw, PH - 64 - lg.height))
grain(post.convert("RGB"), 3).save(O + "post-2026-12-17-topping.jpg", "JPEG", quality=92, optimize=True, progressive=True)

ims = [Image.open(O + f"C{i}.jpg") for i in range(1, 6)]
s = Image.new("RGB", (1090 * 5, 1920), "white")
for i, im in enumerate(ims): s.paste(im, (i * 1090, 0))
s.resize((s.width // 3, 640)).save(O + "cmp_C.jpg")
print("ok")
