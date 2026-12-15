"""Génère les illustrations produits et packs du site Riingo (SVG, DA du site).
Illustrations génériques et stylisées : aucun logo ni design de marque reproduit.
Usage : python3 tools/visuels.py  -> écrit assets/visuels/*.svg
"""
import os

INK = '#1D1B16'
PINE = '#FBEEBA'
DEEP = '#F2D46B'
SHADOW = '#EAD68F'
W = 14  # épaisseur de trait

OUT = os.path.join(os.path.dirname(__file__), '..', 'assets', 'visuels')


def frame(inner, size=800):
    lattice = ''.join(
        f'<line x1="{x}" y1="0" x2="{x + size}" y2="{size}"/><line x1="{x + size}" y1="0" x2="{x}" y2="{size}"/>'
        for x in range(-size, size + 1, 90))
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {size} {size}" width="{size}" height="{size}">
<rect width="{size}" height="{size}" fill="{PINE}"/>
<g stroke="{INK}" stroke-opacity=".06" stroke-width="3">{lattice}</g>
<g fill="none" stroke="{INK}" stroke-width="{W}" stroke-linecap="round" stroke-linejoin="round">{inner}</g>
</svg>'''


def shadow(cx, cy, rx, ry=22):
    return f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" fill="{SHADOW}" stroke="none"/>'


# ---------- objets (coordonnées absolues, centrés autour de (cx, cy)) ----------
def phone(cx, cy, h=360, body='#fff', screen='#FFF6D6', tilt=0, cam='left'):
    w = h * 0.5
    x, y = cx - w / 2, cy - h / 2
    r = w * 0.16
    s = f'<g transform="rotate({tilt} {cx} {cy})">'
    s += f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{body}"/>'
    m = w * 0.08
    s += f'<rect x="{x + m}" y="{y + m}" width="{w - 2 * m}" height="{h - 2 * m}" rx="{r * 0.7}" fill="{screen}" stroke-width="{W * 0.6}"/>'
    # widgets génériques à l'écran
    g = (w - 2 * m) * 0.18
    for i in range(3):
        for j in range(2):
            gx = x + m + (w - 2 * m) * (0.18 + 0.34 * i) - g / 2
            gy = y + m + h * (0.2 + 0.17 * j)
            s += f'<rect x="{gx}" y="{gy}" width="{g}" height="{g}" rx="{g * 0.28}" fill="{DEEP}" stroke-width="{W * 0.45}"/>'
    s += f'<rect x="{x + m + (w - 2 * m) * 0.15}" y="{y + h * 0.62}" width="{(w - 2 * m) * 0.7}" height="{h * 0.16}" rx="{g * 0.3}" fill="#fff" stroke-width="{W * 0.45}"/>'
    s += f'<line x1="{cx - w * 0.12}" y1="{y + h - m * 1.9}" x2="{cx + w * 0.12}" y2="{y + h - m * 1.9}" stroke-width="{W * 0.5}"/>'
    s += f'<line x1="{x + w + W * 0.2}" y1="{y + h * 0.22}" x2="{x + w + W * 0.2}" y2="{y + h * 0.34}" stroke-width="{W * 0.7}"/>'
    return s + '</g>'


def laptop(cx, cy, w=470, body='#fff', screen='#FFF6D6', dark=False):
    h = w * 0.6
    x, y = cx - w / 2, cy - h * 0.62
    lid = INK if dark else body
    s = f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="22" fill="{lid}"/>'
    m = 22
    s += f'<rect x="{x + m}" y="{y + m}" width="{w - 2 * m}" height="{h - 2 * m}" rx="10" fill="{screen}" stroke-width="{W * 0.6}"/>'
    # fenêtres à l'écran
    s += f'<rect x="{x + m + 26}" y="{y + m + 26}" width="{(w - 2 * m) * 0.5}" height="{(h - 2 * m) * 0.55}" rx="10" fill="#fff" stroke-width="{W * 0.5}"/>'
    s += f'<rect x="{x + m + (w - 2 * m) * 0.6}" y="{y + m + 26}" width="{(w - 2 * m) * 0.3}" height="{(h - 2 * m) * 0.25}" rx="10" fill="{DEEP}" stroke-width="{W * 0.5}"/>'
    s += f'<rect x="{x + m + (w - 2 * m) * 0.6}" y="{y + m + 26 + (h - 2 * m) * 0.32}" width="{(w - 2 * m) * 0.3}" height="{(h - 2 * m) * 0.23}" rx="10" fill="#fff" stroke-width="{W * 0.5}"/>'
    by = y + h
    base = INK if dark else body
    s += f'<path d="M{x - 40} {by + 4} L{x + w + 40} {by + 4} Q{x + w + 40} {by + 34} {x + w + 6} {by + 34} L{x - 6} {by + 34} Q{x - 40} {by + 34} {x - 40} {by + 4} Z" fill="{base}"/>'
    s += f'<line x1="{cx - 50}" y1="{by + 4}" x2="{cx + 50}" y2="{by + 4}" stroke="{PINE if dark else INK}" stroke-width="{W * 0.5}"/>'
    return s


def tablet(cx, cy, w=420, tilt=-6):
    h = w * 0.72
    x, y = cx - w / 2, cy - h / 2
    s = f'<g transform="rotate({tilt} {cx} {cy})"><rect x="{x}" y="{y}" width="{w}" height="{h}" rx="30" fill="#fff"/>'
    m = 22
    s += f'<rect x="{x + m}" y="{y + m}" width="{w - 2 * m}" height="{h - 2 * m}" rx="14" fill="#FFF6D6" stroke-width="{W * 0.6}"/>'
    # dessin / plan à l'écran
    s += f'<path d="M{x + 70} {y + h - 70} C {x + 140} {y + 90}, {x + 230} {y + h - 40}, {x + w - 80} {y + 90}" stroke-width="{W * 0.7}"/>'
    s += f'<circle cx="{x + w - 80}" cy="{y + 90}" r="16" fill="{DEEP}" stroke-width="{W * 0.6}"/>'
    s += '</g>'
    # stylet
    s += f'<g transform="rotate(38 {cx + w * 0.48} {cy + h * 0.32})"><rect x="{cx + w * 0.48 - 10}" y="{cy + h * 0.32 - 130}" width="20" height="230" rx="10" fill="#fff" stroke-width="{W * 0.7}"/><path d="M{cx + w * 0.48 - 10} {cy + h * 0.32 + 100} L{cx + w * 0.48} {cy + h * 0.32 + 130} L{cx + w * 0.48 + 10} {cy + h * 0.32 + 100}" fill="{DEEP}" stroke-width="{W * 0.7}"/></g>'
    return s


def monitor(cx, cy, w=500):
    h = w * 0.6
    x, y = cx - w / 2, cy - h * 0.7
    s = f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="18" fill="{INK}"/>'
    m = 16
    s += f'<rect x="{x + m}" y="{y + m}" width="{w - 2 * m}" height="{h - 2 * m - 12}" rx="8" fill="#FFF6D6" stroke="none"/>'
    s += f'<rect x="{x + m + 30}" y="{y + m + 30}" width="{(w - 2 * m) * 0.42}" height="{(h - 2 * m) * 0.6}" rx="10" fill="#fff" stroke-width="{W * 0.5}"/>'
    bx = x + m + 30 + (w - 2 * m) * 0.42 + 26
    for i, hh in enumerate([0.25, 0.42, 0.33, 0.55]):
        bh = (h - 2 * m) * hh
        s += f'<rect x="{bx + i * 44}" y="{y + h - m - 40 - bh}" width="28" height="{bh}" rx="6" fill="{DEEP}" stroke-width="{W * 0.45}"/>'
    s += f'<path d="M{cx - 18} {y + h} L{cx - 26} {y + h + 70} L{cx + 26} {y + h + 70} L{cx + 18} {y + h} Z" fill="#fff"/>'
    s += f'<rect x="{cx - 110}" y="{y + h + 70}" width="220" height="22" rx="11" fill="#fff"/>'
    return s


def dock(cx, cy, w=260):
    h = w * 0.36
    x, y = cx - w / 2, cy - h / 2
    s = f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="22" fill="#fff"/>'
    for i in range(4):
        s += f'<rect x="{x + 30 + i * 52}" y="{cy - 9}" width="30" height="18" rx="5" fill="{DEEP}" stroke-width="{W * 0.45}"/>'
    s += f'<path d="M{x + w} {cy} C {x + w + 80} {cy}, {x + w + 40} {cy + 120}, {x + w + 130} {cy + 110}" stroke-width="{W * 0.7}"/>'
    s += f'<rect x="{x + w + 126}" y="{cy + 98}" width="40" height="24" rx="6" fill="#fff" stroke-width="{W * 0.6}"/>'
    return s


def keyboard_mouse(cx, cy, w=440):
    h = w * 0.47
    x, y = cx - w / 2 - 50, cy - h / 2
    s = f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="20" fill="#fff"/>'
    kw = (w - 60) / 10
    for r in range(3):
        for c in range(10 - (1 if r == 2 else 0)):
            s += f'<rect x="{x + 30 + c * kw + (kw / 2 if r == 1 else 0)}" y="{y + 26 + r * (kw + 6)}" width="{kw - 10}" height="{kw - 10}" rx="5" fill="{PINE}" stroke-width="{W * 0.35}"/>'
    s += f'<rect x="{x + 30 + kw * 2.5}" y="{y + 26 + 3 * (kw + 6)}" width="{kw * 5}" height="{kw - 10}" rx="5" fill="{DEEP}" stroke-width="{W * 0.35}"/>'
    mx, my = x + w + 90, cy + 10
    s += f'<rect x="{mx - 50}" y="{my - 80}" width="100" height="160" rx="50" fill="#fff"/>'
    s += f'<line x1="{mx}" y1="{my - 80}" x2="{mx}" y2="{my - 20}" stroke-width="{W * 0.6}"/>'
    s += f'<rect x="{mx - 7}" y="{my - 58}" width="14" height="26" rx="7" fill="{DEEP}" stroke-width="{W * 0.45}"/>'
    return s


def headset(cx, cy, r=170):
    s = f'<path d="M{cx - r} {cy + 40} L{cx - r} {cy - 10} A {r} {r} 0 0 1 {cx + r} {cy - 10} L{cx + r} {cy + 40}"/>'
    s += f'<path d="M{cx - r + 26} {cy - 30} A {r - 26} {r - 26} 0 0 1 {cx + r - 26} {cy - 30}" stroke-width="{W * 0.5}"/>'
    for sx in (-1, 1):
        ex = cx + sx * r
        s += f'<rect x="{ex - 48}" y="{cy + 10}" width="96" height="140" rx="40" fill="#fff"/>'
        s += f'<rect x="{ex - 26}" y="{cy + 36}" width="52" height="88" rx="24" fill="{DEEP}" stroke-width="{W * 0.5}"/>'
    s += f'<path d="M{cx - r + 30} {cy + 140} C {cx - r + 60} {cy + 230}, {cx - 40} {cy + 230}, {cx - 10} {cy + 200}" stroke-width="{W * 0.8}"/>'
    s += f'<circle cx="{cx - 4}" cy="{cy + 196}" r="16" fill="{INK}"/>'
    return s


# ---------- produits ----------
PRODUITS = {
    'iphone-17': lambda: shadow(400, 610, 150) + phone(400, 400, tilt=-8),
    'iphone-17e': lambda: shadow(400, 610, 140) + phone(400, 400, h=340, tilt=6),
    'iphone-16-reconditionne': lambda: shadow(400, 610, 150) + phone(400, 400, body=DEEP, tilt=-4),
    'galaxy-a57': lambda: shadow(400, 615, 150) + phone(400, 395, h=380, screen='#fff', tilt=8),
    'macbook-air-13-m5': lambda: shadow(400, 560, 280) + laptop(400, 420),
    'thinkpad-e14-gen7': lambda: shadow(400, 560, 280) + laptop(400, 420, dark=True),
    'macbook-pro-14-m5-pro': lambda: shadow(400, 575, 300) + laptop(400, 430, w=500, body='#fff', screen='#fff'),
    'ipad-11': lambda: shadow(400, 600, 230) + tablet(390, 400),
    'dell-p2425h': lambda: shadow(400, 600, 200) + monitor(400, 430, w=440),
    'dell-p2725h': lambda: shadow(400, 610, 230) + monitor(400, 430, w=520),
    'dell-ud22': lambda: shadow(380, 470, 170) + dock(330, 400),
    'logitech-mx-keys-s-combo': lambda: shadow(400, 520, 300) + keyboard_mouse(400, 420),
    'jabra-evolve2-55': lambda: shadow(400, 620, 190) + headset(400, 370),
}

# ---------- packs (compositions) ----------
PACKS = {
    'nomade': lambda: shadow(420, 600, 320) + f'<g transform="translate(150 330) scale(.55)">{headset(0, 0, r=150)}</g>' + laptop(430, 460, w=380) + phone(640, 470, h=250, tilt=8),
    'bureau-pc': lambda: shadow(400, 640, 330) + monitor(400, 330, w=440) + f'<g transform="translate(150 560) scale(.55)">{keyboard_mouse(400, 0)}</g>',
    'terrain': lambda: shadow(400, 610, 300) + tablet(330, 410, w=380) + phone(590, 420, h=300, tilt=10),
    'createur': lambda: shadow(400, 620, 340) + monitor(450, 360, w=420) + laptop(250, 520, w=300, screen='#fff'),
}

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for name, f in {**PRODUITS, **{'pack-' + k: v for k, v in PACKS.items()}}.items():
        with open(os.path.join(OUT, name + '.svg'), 'w') as fh:
            fh.write(frame(f()))
    print(len(PRODUITS) + len(PACKS), 'visuels écrits dans', os.path.normpath(OUT))
