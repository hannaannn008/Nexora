# Writes Android launcher icons + dark splash from the Nexora logo masters in brand/ (pre-rendered PNGs; Pillow only).
import glob, os, subprocess, sys
try:
    from PIL import Image, ImageDraw
except ImportError:
    subprocess.check_call([sys.executable, "-m", "pip", "install", "-q", "pillow"])
    from PIL import Image, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__))
BG = (6, 9, 18)
FULL = Image.open(f"{HERE}/brand/nexora_icon_1024.png").convert("RGBA")     # rounded-corner icon (legacy launchers)
SQUARE = Image.open(f"{HERE}/brand/nexora_square_1024.png").convert("RGBA")  # full-bleed (round launcher mask)
MARK = Image.open(f"{HERE}/brand/nexora_mark_1024.png").convert("RGBA")      # transparent (adaptive foreground)
rs = lambda im, n: im.resize((n, n), Image.LANCZOS)
res = "android/app/src/main/res"
for dens, px in {"mdpi": 48, "hdpi": 72, "xhdpi": 96, "xxhdpi": 144, "xxxhdpi": 192}.items():
    d = f"{res}/mipmap-{dens}"; os.makedirs(d, exist_ok=True)
    rs(FULL, px).save(f"{d}/ic_launcher.png")
    m = Image.new("L", (px * 4, px * 4), 0); ImageDraw.Draw(m).ellipse((0, 0, px * 4 - 1, px * 4 - 1), fill=255); m = m.resize((px, px), Image.LANCZOS)
    rd = Image.new("RGBA", (px, px), (0, 0, 0, 0)); rd.paste(rs(SQUARE, px), (0, 0), m); rd.save(f"{d}/ic_launcher_round.png")
    fg = px * 108 // 48; canvas = Image.new("RGBA", (fg, fg), (0, 0, 0, 0)); k = int(fg * 0.70)
    canvas.paste(rs(MARK, k), ((fg - k) // 2, (fg - k) // 2), rs(MARK, k)); canvas.save(f"{d}/ic_launcher_foreground.png")
os.makedirs(f"{res}/values", exist_ok=True)
open(f"{res}/values/ic_launcher_background.xml", "w").write('<?xml version="1.0" encoding="utf-8"?>\n<resources><color name="ic_launcher_background">#0A0F2A</color></resources>\n')
n = 0
for f in glob.glob(f"{res}/**/splash*.png", recursive=True):
    w, h = Image.open(f).size; Image.new("RGB", (w, h), BG).save(f); n += 1
print("icons written; splash images replaced:", n)
