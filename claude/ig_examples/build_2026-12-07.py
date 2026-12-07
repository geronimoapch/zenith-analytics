import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from ig_render_v2 import *
P = "/home/claude/work/site/ph/"
O = "/home/claude/work/out4/"
N = " "
MAXW = W - 2 * X

def quote_frame(path, big, quote, who, what):
    c = canvas(RED); d = ImageDraw.Draw(c)
    text(d, (X, 330), "Что пишут чаще всего", F(ONE, 34, 500), (255, 225, 222))
    fb = fit(big, UNB, 900, MAXW, 200)
    text(d, (X - 6, 330 + 80 + fb.size), big, fb, WHITE)
    y = 330 + 80 + fb.size + 150
    y = para(d, X, y, quote, F(ONE, 50, 500), WHITE, 66)
    y += 40
    text(d, (X, y), who, F(UNB, 36, 700), INK)
    para(d, X, y + 56, what, F(ONE, 34, 400), (255, 228, 225), 46)
    logo(c); save(c, path)

# ===== Серия E: письма =====
c = canvas(INK); d = ImageDraw.Draw(c)
f = fit("Бумажные. С печатью.", UNB, 900, MAXW, 100)
fl = fit("Нам пишут", UNB, 900, MAXW, 150)
lines(d, X, 380, ["Нам пишут", "письма."], fl, WHITE, int(fl.size * 1.1))
text(d, (X, 700), "Бумажные. С печатью.", f, RED)
let = Image.open(P + "letter-abs.jpg").convert("RGB")
let = let.resize((W - 2 * X, round(let.height * (W - 2 * X) / let.width)), Image.LANCZOS)
crop_h = 760
lt = let.crop((0, 0, let.width, min(crop_h, let.height))).convert("RGBA")
c.alpha_composite(lt, (X, 800))
c.alpha_composite(vgrad(W, H, 0.0, 1.0, color=INK, y0=0.62, y1=0.82))
d = ImageDraw.Draw(c)
para(d, X, 1560, "Мы их собрали. Вот что там чаще всего.", F(ONE, 40, 400), SOFT, 54)
logo(c, y=1640, h=40); save(c, O + "E1.jpg")

quote_frame(O + "E2.jpg", "В срок.", "«Все материалы поставлялись безупречно и строго в согласованные графики.»",
            "ТОО «Advanced Building Solutions»", "огнезащита КЕДР для спорткомплекса в Семее")
quote_frame(O + "E3.jpg", "С документами.", "«…был предоставлен весь пакет документов по материалу.»",
            "ТОО «Техно Строй KZ 2022»", "краска ХВ-785")
quote_frame(O + "E4.jpg", "С подбором.", "«…удалось добиться безупречной ровности, высокой прочности и износостойкости полов.»",
            "ТОО «Полы Казахстана»", "материалы для промышленных полов")

c = canvas(INK); d = ImageDraw.Draw(c)
text(d, (X - 20, 900), "10", F(UNB, 560, 900), RED)
text(d, (X, 1040), "писем", F(UNB, 120, 900), WHITE)
fz = F(UNB, 54, 700)
y = lines(d, X, 1220, ["Рамочек на все", "не хватило —"], fz, WHITE, 68)
text(d, (X, y), "выложили на сайт.", fz, RED)
para(d, X, y + 90, "Оригиналы — в разделе «Отзывы» на zenith-invest.kz.", F(ONE, 34, 400), SOFT, 46)
logo(c); save(c, O + "E5.jpg")

# ===== Серия F: школы =====
c = canvas(INK); d = ImageDraw.Draw(c)
f = fit("проверяют дневники.", UNB, 900, MAXW, 100)
y = lines(d, X, 360, ["Родители", "проверяют дневники."], f, WHITE, int(f.size * 1.15))
text(d, (X, y), "Мы — огнезащиту.", f, RED)
yb = band(c, P + "shkola-haileybury-g2.webp", y + 70, h=640, fx=0.5)
d = ImageDraw.Draw(c)
para(d, X, yb + 90, "Шесть школ в нашем списке. Показываем изнутри.", F(ONE, 44, 400), SOFT, 58)
logo(c); save(c, O + "F1.jpg")

c = fullbleed(P + "shkola-asyl-arman-g3.webp", fx=0.5, darken=0.2)
c.alpha_composite(vgrad(W, H, 0.85, 0.0, y0=0.0, y1=0.42))
c.alpha_composite(vgrad(W, H, 0.0, 0.92, y0=0.5, y1=0.86))
d = ImageDraw.Draw(c)
text(d, (X, 300), "Алматинская обл. · школа «Асыл-Арман»", F(ONE, 34, 500), (235, 235, 238))
fh = fit("2 000 учеников.", UNB, 800, MAXW, 90)
lines(d, X, 420, ["На", "2" + N + "000 учеников."], fh, WHITE, int(fh.size * 1.15))
text(d, (X - 4, 1330), "1" + N + "356" + N + "м²", fit("1 356 м²", UNB, 900, MAXW, 190), RED)
para(d, X, 1420, "металла в огнезащите КЕДР. Каркас сдал свой экзамен раньше всех.", F(ONE, 44, 500), WHITE, 58)
logo(c); save(c, O + "F2.jpg")

c = canvas(RED); d = ImageDraw.Draw(c)
text(d, (X, 330), "Астана · школа на 1" + N + "100 мест в Триатлон Парке", F(ONE, 32, 500), (255, 225, 222))
fh = fit("25 717 м² огнезащиты", UNB, 800, MAXW, 70)
lines(d, X, 450, ["25" + N + "717" + N + "м²", "огнезащиты за"], fh, WHITE, int(fh.size * 1.18))
text(d, (X - 10, 1000), "4", F(UNB, 560, 900), WHITE)
text(d, (X, 1140), "месяца", F(UNB, 110, 900), INK)
para(d, X, 1270, "Примерно столько длится первое полугодие. Только мы не уходили на каникулы.", F(ONE, 46, 500), WHITE, 60)
logo(c); save(c, O + "F3.jpg")

c = fullbleed(P + "chastnaya-shkola-900-darabo-g1.webp", fx=0.5, darken=0.25)
c.alpha_composite(vgrad(W, H, 0.85, 0.0, y0=0.0, y1=0.42))
c.alpha_composite(vgrad(W, H, 0.0, 0.92, y0=0.5, y1=0.86))
d = ImageDraw.Draw(c)
text(d, (X, 300), "Алматы · частная школа на 900 мест", F(ONE, 34, 500), (235, 235, 238))
fh = fit("1 308 м² огнезащиты", UNB, 800, MAXW, 84)
lines(d, X, 420, ["1" + N + "308" + N + "м²", "огнезащиты за"], fh, WHITE, int(fh.size * 1.15))
text(d, (X - 4, 1330), "13 дней.", F(UNB, 170, 900), RED)
para(d, X, 1420, "Некоторые каникулы длятся дольше.", F(ONE, 46, 500), WHITE, 60)
logo(c); save(c, O + "F4.jpg")

c = canvas(INK); d = ImageDraw.Draw(c)
fh = fit("пристройка к школе", UNB, 800, MAXW, 72)
lines(d, X, 360, ["Школа №164,", "Haileybury,", "пристройка к школе", "им. Уалиханова."], fh, WHITE, int(fh.size * 1.18))
yb = band(c, P + "shkola-haileybury-g3.webp", 740, h=480, fx=0.5)
d = ImageDraw.Draw(c)
text(d, (X - 4, yb + 150), "6 школ.", F(UNB, 130, 900), RED)
para(d, X, yb + 230, "Дети об огнезащите не знают. И не должны.", F(ONE, 44, 500), WHITE, 58)
logo(c); save(c, O + "F5.jpg")

# ===== Пост 22.12: коллаж Кашаган =====
PW, PH = 1080, 1350
post = Image.new("RGBA", (PW, PH), INK + (255,))
d = ImageDraw.Draw(post)
text(d, (60, 150), "56" + N + "922" + N + "м²", fit("56 922 м²", UNB, 900, PW - 120, 150), WHITE)
text(d, (60, 230), "огнезащиты на Кашагане", F(UNB, 50, 800), RED)
g = 10; top = 290
big_h = 560
p1 = sharpen(crop(Image.open(P + "ustanovka-podgotovki-gaza-kashagan-g2.webp"), PW, big_h, 0.5, 0.55)).convert("RGBA")
post.alpha_composite(p1, (0, top))
sw = (PW - g) // 2; sh = PH - (top + big_h + g)
p2 = sharpen(crop(Image.open(P + "ustanovka-podgotovki-gaza-kashagan-g1.webp"), sw, sh, 0.5, 0.5)).convert("RGBA")
p3 = sharpen(crop(Image.open(P + "ustanovka-podgotovki-gaza-kashagan-g4.webp"), PW - sw - g, sh, 0.5, 0.5)).convert("RGBA")
post.alpha_composite(p2, (0, top + big_h + g)); post.alpha_composite(p3, (sw + g, top + big_h + g))
post.alpha_composite(vgrad(PW, PH, 0.0, 0.6, y0=0.85, y1=1.0))
d = ImageDraw.Draw(post)
text(d, (60, PH - 56), "Атырау · 2025", F(ONE, 30, 500), WHITE)
lw = 200; lg = LOGO_W.resize((lw, round(LOGO_W.height * lw / LOGO_W.width)), Image.LANCZOS)
post.alpha_composite(lg, (PW - 60 - lw, PH - 48 - lg.height))
grain(post.convert("RGB"), 3).save(O + "post-2026-12-22-kashagan.jpg", "JPEG", quality=92, optimize=True, progressive=True)

for ser in "EF":
    ims = [Image.open(O + f"{ser}{i}.jpg") for i in range(1, 6)]
    s = Image.new("RGB", (1090 * 5, 1920), "white")
    for i, im in enumerate(ims): s.paste(im, (i * 1090, 0))
    s.resize((s.width // 3, 640)).save(O + f"cmp_{ser}.jpg")
print("ok")
