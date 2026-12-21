# Membuat ikon launcher, ikon notifikasi, dan splash dari logo di dalam aplikasi.
# Jalankan: python3 tools/make-icons.py  (butuh: pip install cairosvg)
import os, io
import cairosvg
from PIL import Image

OUT = 'resources/android/res'
BAG = ('<path d="M5 8h14l-1 12H6L5 8z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/>'
       '<path d="M12 17s-3-1.9-3-3.9a1.6 1.6 0 0 1 3-.7 1.6 1.6 0 0 1 3 .7c0 2-3 3.9-3 3.9z" fill="#fff"/>')
GRAD = ('<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">'
        '<stop offset="0" stop-color="#ff8a5c"/><stop offset="1" stop-color="#ee4d6b"/></linearGradient></defs>')

def bag(size, pad_units, color='#fff'):
    s = size / (24 + 2 * pad_units)
    return (f'<g transform="translate({pad_units * s} {pad_units * s}) scale({s})" fill="none" stroke="{color}" '
            f'stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">{BAG.replace("#fff", color)}</g>')

def png(svg, px):
    return Image.open(io.BytesIO(cairosvg.svg2png(bytestring=svg.encode(), output_width=px, output_height=px))).convert('RGBA')

def save(img, path):
    os.makedirs(os.path.dirname(path), exist_ok=True); img.save(path)

# adaptive foreground (108dp, isi di zona aman 66dp) - gradien penuh agar warna sama dengan logo
fg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 108 108">{GRAD}<rect width="108" height="108" fill="url(#g)"/>{bag(108, 6.9)}</svg>'
# ikon lama (kotak membulat) dan bulat
sq = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 108 108">{GRAD}<rect width="108" height="108" rx="24" fill="url(#g)"/>{bag(108, 3.5)}</svg>'
rd = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 108 108">{GRAD}<circle cx="54" cy="54" r="54" fill="url(#g)"/>{bag(108, 4.5)}</svg>'

dens = {'mdpi': 1, 'hdpi': 1.5, 'xhdpi': 2, 'xxhdpi': 3, 'xxxhdpi': 4}
for d, m in dens.items():
    save(png(fg, int(108 * m)), f'{OUT}/mipmap-{d}/ic_launcher_foreground.png')
    save(png(sq, int(48 * m)), f'{OUT}/mipmap-{d}/ic_launcher.png')
    save(png(rd, int(48 * m)), f'{OUT}/mipmap-{d}/ic_launcher_round.png')
    # ikon notifikasi: siluet putih transparan, 24dp
    ns = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">{bag(24, 0, "#ffffff")}</svg>'
    save(png(ns, int(24 * m)), f'{OUT}/drawable-{d}/ic_stat_bag.png')

os.makedirs(f'{OUT}/mipmap-anydpi-v26', exist_ok=True)
for n in ('ic_launcher', 'ic_launcher_round'):
    open(f'{OUT}/mipmap-anydpi-v26/{n}.xml', 'w').write(
        '<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n'
        '    <background android:drawable="@color/ic_launcher_background"/>\n'
        '    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>\n</adaptive-icon>\n')
os.makedirs(f'{OUT}/values', exist_ok=True)
open(f'{OUT}/values/ic_launcher_background.xml', 'w').write(
    '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#F5674F</color>\n</resources>\n')

# splash: latar gelap + logo di tengah
def splash(w, h, path):
    bg = Image.new('RGBA', (w, h), (23, 17, 14, 255))
    L = int(min(w, h) * 0.28)
    logo = png(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 108 108">{GRAD}<rect width="108" height="108" rx="26" fill="url(#g)"/>{bag(108, 3.5)}</svg>', L)
    bg.alpha_composite(logo, ((w - L) // 2, (h - L) // 2))
    os.makedirs(os.path.dirname(path), exist_ok=True); bg.convert('RGB').save(path)
splash(1080, 1920, 'resources/android/splash-port.png')
splash(1920, 1080, 'resources/android/splash-land.png')

# pratinjau
save(png(sq, 512), 'resources/icon-preview.png')
print('selesai')
