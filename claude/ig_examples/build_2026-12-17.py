import sys
sys.path.insert(0, "/home/claude/zenith-analytics/claude")
from ig_render_v2 import *
from ig_render_v2 import LOGO_W, LOGO_D
from PIL import ImageOps
O = "/home/claude/work/out7/"; PW, PH = 1080, 1350; M = 72
def putlogo(c, lg, x, y, w=200):
    l = lg.resize((w, round(lg.height * w / lg.width)), Image.LANCZOS); c.alpha_composite(l, (x, y - l.height))

# ===== 29.12: светлый минимализм =====
PAPER = (243, 240, 234)
c = Image.new("RGBA", (PW, PH), PAPER + (255,))
strip = sharpen(crop(Image.open("/home/claude/work/rust_column.jpg"), 330, PH - 2 * M, 0.45, 0.5)).convert("RGBA")
c.alpha_composite(strip, (PW - M - 330, M))
d = ImageDraw.Draw(c)
fh = F(UNB, 54, 800)
lines(d, M, 190, ["Ржавчину", "не всегда", "счищают", "до блеска."], fh, INK, 68)
text(d, (M - 4, 760), "50", F(UNB, 230, 900), RED)
text(d, (M, 850), "мкм", F(UNB, 64, 800), RED)
para(d, M, 950, "Столько плотной ржавчины допускают по паспорту грунт-эмали по ржавчине. Рыхлую — снимают.", F(ONE, 34, 500), (70, 70, 74), 46, maxw=PW - 2 * M - 330 - 50)
putlogo(c, LOGO_D, M, PH - M)
grain(c.convert("RGB"), 3).save(O + "post-2026-12-29-po-rzhavchine.jpg", "JPEG", quality=92, optimize=True, progressive=True)

# ===== 31.12: холодный дуотон =====
ph = crop(Image.open("/home/claude/work/snow_steel.jpg"), PW, PH, 0.5, 0.5).convert("L")
ph = ImageOps.autocontrast(ph, cutoff=1)
duo = ImageOps.colorize(ph, black=(10, 18, 34), white=(150, 170, 196)).convert("RGBA")
c = sharpen(duo.convert("RGB")).convert("RGBA")
c.alpha_composite(vgrad(PW, PH, 0.55, 0.0, color=(6, 10, 20), y0=0.0, y1=0.45))
c.alpha_composite(vgrad(PW, PH, 0.0, 0.85, color=(6, 10, 20), y0=0.45, y1=0.95))
d = ImageDraw.Draw(c)
fh = F(UNB, 64, 800)
lines(d, M, 170, ["Огнезащита,", "которой не страшен", "Новый год на улице."], fh, WHITE, 80)
text(d, (M - 6, 1010), "−60…+60 °C", fit("−60…+60 °C", UNB, 900, PW - 2 * M, 150), RED)
para(d, M, 1090, "КЕДР-АС для металла на открытом воздухе. Наносить можно от −10 °C.", F(ONE, 36, 500), WHITE, 48, maxw=PW - 2 * M)
putlogo(c, LOGO_W, M, PH - M)
grain(c.convert("RGB"), 4).save(O + "post-2026-12-31-kedr-as.jpg", "JPEG", quality=92, optimize=True, progressive=True)
print("ok")
