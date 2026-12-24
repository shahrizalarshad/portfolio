"""Lukis atlas tekstur untuk kepingan hero (kertas, spreadsheet, chat, telefon).

8 petak 512 px dalam satu gambar 2048 x 1024. Setiap petak: (lebar, tinggi) kawasan
yang dipakai, di tengah petak. Sudut kiri atas petak ialah warna polos untuk tepi model.
"""

import os
import tempfile

from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
FONT = os.path.join(HERE, "../templates/assets/bricolage-grotesque.woff2")
T = 512
INK = (18, 18, 18)
MID = (120, 120, 118)
PAPER = (246, 246, 243)
RULE = (205, 205, 201)

_fonts = {}


def font(size, weight=500):
    if weight not in _fonts:
        f = TTFont(FONT)
        axes = {a.axisTag: a.defaultValue for a in f["fvar"].axes}
        axes["wght"] = weight
        f = instantiateVariableFont(f, axes)
        f.flavor = None
        path = os.path.join(tempfile.gettempdir(), f"bricolage-{weight}.ttf")
        f.save(path)
        _fonts[weight] = path
    return ImageFont.truetype(_fonts[weight], size)


def text(d, xy, s, size, fill=INK, weight=500, anchor="la"):
    d.text(xy, s, font=font(size, weight), fill=fill, anchor=anchor)


def invoice(d, w, h):
    text(d, (28, 26), "INVOICE", 44, weight=700)
    text(d, (w - 28, 40), "No. 0381", 21, MID, anchor="ra")
    d.line((28, 92, w - 28, 92), fill=INK, width=3)
    y = 116
    for item, amt in [("LCD screen x4", "720.00"), ("Battery x10", "450.00"), ("Labour", "180.00"), ("Delivery", "25.00")]:
        text(d, (28, y), item, 23)
        text(d, (w - 28, y), amt, 23, anchor="ra")
        d.line((28, y + 38, w - 28, y + 38), fill=RULE, width=2)
        y += 52
    text(d, (28, y + 14), "Total RM", 30, weight=700)
    text(d, (w - 28, y + 14), "1,375.00", 30, weight=700, anchor="ra")
    text(d, (28, h - 60), "Paid? Not sure", 24, MID)


def stockcount(d, w, h):
    text(d, (28, 26), "Stock count", 40, weight=700)
    text(d, (28, 76), "Branch: Subang", 22, MID)
    y = 122
    for item, a, b in [("Screens", "14", "11"), ("Batteries", "32", "?"), ("Cables", "60", "58"), ("Cases", "25", "19"), ("Chargers", "18", "?")]:
        text(d, (28, y), item, 24)
        text(d, (w - 110, y), a, 24, MID, anchor="ra")
        d.line((w - 142, y + 17, w - 106, y + 17), fill=INK, width=3)
        text(d, (w - 32, y), b, 27, weight=700, anchor="ra")
        d.line((28, y + 42, w - 28, y + 42), fill=RULE, width=2)
        y += 58
    text(d, (28, h - 62), "Count again Friday", 24, MID)


def sheet(name, rows, bad):
    def draw(d, w, h):
        d.rectangle((0, 0, w, 50), fill=INK)
        text(d, (18, 10), name, 25, PAPER, 600)
        cols = [0, 44, 220, 340, w]
        rh = (h - 50) / 7
        for r in range(7):
            y = 50 + r * rh
            d.rectangle((0, y, 44, y + rh), fill=(226, 226, 222))
            text(d, (22, y + rh / 2), str(212 + r), 17, MID, anchor="mm")
            for c in range(3):
                x0, x1 = cols[c + 1], cols[c + 2]
                v = rows[r][c]
                if (r, c) in bad:
                    d.rectangle((x0, y, x1, y + rh), fill=INK)
                text(d, (x0 + 10, y + rh / 2), v, 21, PAPER if (r, c) in bad else INK, 700 if (r, c) in bad else 500, "lm")
            d.line((0, y, w, y), fill=RULE, width=2)
        for x in cols[1:-1]:
            d.line((x, 50, x, h), fill=RULE, width=2)

    return draw


STOCK = [["Item", "PJ", "Subang"], ["Screen A54", "12", "9"], ["Screen S24", "#REF!", "#REF!"], ["Battery 15", "31", "#REF!"], ["Battery 14", "8", "8 ?"], ["Port C", "22", "17"], ["Total", "#REF!", "#REF!"]]
PAY = [["Name", "OT", "EPF"], ["Staff 01", "6.5", "231"], ["Staff 02", "4", "198"], ["Staff 03", "#N/A", "redo"], ["Staff 04", "9", "264"], ["Staff 05", "2", "187"], ["Total", "#N/A", "#N/A"]]


def chat(lines, when, dark=False):
    def draw(d, w, h):
        y = 34 + (3 - len(lines)) * 20
        for ln in lines:
            text(d, (36, y), ln, 38, PAPER if dark else INK, 600)
            y += 50
        text(d, (w - 32, h - 48), when, 22, (170, 170, 168) if dark else MID, anchor="ra")

    return draw


def phone(kind):
    def draw(d, w, h):
        d.rectangle((0, 0, w, h), fill=(10, 10, 10))
        d.rounded_rectangle((9, 9, w - 9, h - 9), 30, fill=PAPER if kind == "chats" else (24, 24, 24))
        d.rounded_rectangle((w / 2 - 34, 20, w / 2 + 34, 36), 8, fill=(10, 10, 10))
        if kind == "chats":
            text(d, (26, 54), "Chats", 32, weight=700)
            y = 106
            for n, m, c in [("Branch Group", "Ada stock tak?", "47"), ("Supplier", "Invoice mana", "3"), ("HR", "OT belum masuk", "12"), ("Subang", "Screen habis", "8"), ("Klang", "Harga berapa", "5"), ("Runner", "Dah sampai", "1")]:
                d.ellipse((24, y, 60, y + 36), fill=(200, 200, 196))
                text(d, (70, y - 4), n, 18, weight=700)
                text(d, (70, y + 17), m, 15, MID)
                d.rounded_rectangle((w - 56, y + 5, w - 24, y + 28), 11, fill=INK)
                text(d, (w - 40, y + 16), c, 14, PAPER, 700, "mm")
                y += 63
        else:
            text(d, (w / 2, 150), "18:47", 74, PAPER, 700, "mm")
            y = 226
            for a, b in [("9 missed calls", "Branch Group"), ("Reminder", "Payroll due today"), ("New message", "Boss, urgent")]:
                d.rounded_rectangle((22, y, w - 22, y + 66), 14, fill=(52, 52, 52))
                text(d, (36, y + 9), a, 19, PAPER, 700)
                text(d, (36, y + 35), b, 16, (180, 180, 178))
                y += 78

    return draw


# nama: (petak, lebar px, tinggi px, warna latar, lukisan)
TILES = {
    "invoice": (0, 372, 508, PAPER, invoice),
    "stockcount": (1, 372, 508, (232, 232, 228), stockcount),
    "stock": (2, 508, 352, (255, 255, 255), sheet("Stock_FINAL_v4_new.xlsx", STOCK, {(2, 1), (2, 2), (3, 2), (6, 1), (6, 2)})),
    "payroll": (3, 508, 352, (255, 255, 255), sheet("Payroll_May_manual.xlsx", PAY, {(3, 1), (6, 1), (6, 2)})),
    "chat-a": (4, 508, 268, (250, 250, 248), chat(["Boss, PJ habis", "stok screen. Subang", "ada extra ke?"], "09:41")),
    "chat-b": (5, 508, 268, (58, 58, 58), chat(["Siapa ada fail", "yang latest?"], "17:52", True)),
    "phone-a": (6, 254, 508, (10, 10, 10), phone("chats")),
    "phone-b": (7, 254, 508, (10, 10, 10), phone("lock")),
}


def build(path):
    atlas = Image.new("RGB", (T * 4, T * 2), PAPER)
    for idx, w, h, bg, fn in TILES.values():
        tile = Image.new("RGB", (T, T), bg)
        face = Image.new("RGB", (w, h), bg)
        fn(ImageDraw.Draw(face), w, h)
        tile.paste(face, ((T - w) // 2, (T - h) // 2))
        atlas.paste(tile, ((idx % 4) * T, (idx // 4) * T))
    atlas.save(path)


# ---------- tekstur untuk objek "Selected work" ----------


def job_screen(w, h):
    """Skrin telefon GeekFix: contoh kerja yang sama dengan suapan di hero."""
    img = Image.new("RGB", (w, h), (12, 12, 12))
    d = ImageDraw.Draw(img)
    text(d, (52, 34), "09:41", 32, PAPER, 600)
    text(d, (48, 108), "Today", 82, PAPER, 700)
    text(d, (50, 208), "Petaling Jaya", 34, (160, 160, 158))
    y = 290
    rows = [("iPhone 15 OLED", "JOB-1042", "RM 680"), ("Galaxy S24 battery", "JOB-1043", "RM 240"), ("Stock transfer", "TRF-0319", "12 units"), ("E-invoice", "INV-1042", "Valid"), ("Payroll run", "PAY-0526", "110 staff")]
    for i, (a, b, c) in enumerate(rows):
        on = i == 0
        d.rounded_rectangle((36, y, w - 36, y + 156), 30, fill=PAPER if on else (34, 34, 34))
        text(d, (68, y + 28), a, 40, INK if on else PAPER, 700)
        text(d, (68, y + 88), b, 30, MID if on else (160, 160, 158))
        text(d, (w - 68, y + 88), c, 34, INK if on else PAPER, 600, "ra")
        y += 176
    d.rounded_rectangle((36, h - 226, w - 36, h - 112), 57, fill=PAPER)
    text(d, (w / 2, h - 169), "New job", 42, INK, 700, "mm")
    d.rounded_rectangle((w / 2 - 110, h - 52, w / 2 + 110, h - 42), 5, fill=(160, 160, 158))
    return img


# Rumah atas peta: (x, y) 0-1 dari kiri atas, saiz, putaran, gelap. Elak garis lipat.
HOUSES = [
    (0.055, 0.2, 1.0, 0.2, False), (0.125, 0.17, 1.0, 0.2, True), (0.2, 0.22, 1.1, 0.2, False),
    (0.07, 0.52, 1.1, -0.1, True), (0.19, 0.56, 1.0, -0.1, False), (0.06, 0.8, 1.0, 0.1, False), (0.155, 0.84, 1.1, 0.1, False),
    (0.3, 0.16, 1.0, 0.35, False), (0.38, 0.22, 1.1, 0.35, False), (0.455, 0.14, 1.0, 0.35, True), (0.31, 0.5, 1.0, 0.0, False),
    (0.41, 0.5, 1.2, 0.0, True), (0.42, 0.8, 1.0, -0.2, False), (0.3, 0.88, 1.0, -0.2, False),
    (0.55, 0.18, 1.0, 0.1, False), (0.68, 0.16, 1.1, 0.1, True), (0.56, 0.68, 1.1, 0.0, False), (0.68, 0.64, 1.0, 0.0, False), (0.7, 0.86, 1.0, 0.0, True), (0.56, 0.89, 1.0, 0.0, False),
    (0.8, 0.2, 1.0, -0.3, False), (0.94, 0.16, 1.0, -0.3, True), (0.8, 0.52, 1.1, 0.1, False), (0.93, 0.5, 1.0, 0.1, False), (0.94, 0.8, 1.1, 0.2, False), (0.8, 0.88, 1.0, 0.2, True),
]


def _curve(pts, n=40):
    """Catmull-Rom melalui semua titik."""
    out = []
    p = [pts[0], *pts, pts[-1]]
    for a, b, c, e in zip(p, p[1:], p[2:], p[3:]):
        for i in range(n):
            t = i / n
            out.append(tuple(0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - e[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + e[k]) * t**3) for k in (0, 1)))
    out.append(pts[-1])
    return out


def village_map(w, h):
    import math

    s = 2
    img = Image.new("RGB", (w * s, h * s), (238, 238, 234))
    d = ImageDraw.Draw(img)

    def P(x, y):
        return x * w * s, y * h * s

    def road(pts, width, fill):
        line = [P(*q) for q in _curve(pts)]
        d.line(line, fill=fill, width=width * s, joint="curve")

    # sungai dan garis kontur
    for off in range(5):
        road([(-0.02, 0.98 + off * 0.02), (0.2, 0.7 + off * 0.03), (0.36, 0.66 + off * 0.03), (0.5, 0.8 + off * 0.03), (0.62, 1.02 + off * 0.03)], 3, (208, 208, 204))
    river = [(0.72, -0.02), (0.74, 0.2), (0.62, 0.36), (0.64, 0.5), (0.86, 0.68), (0.88, 1.02)]
    road(river, 46, (206, 208, 208))
    road(river, 3, (178, 180, 180))
    roads = [
        ([(-0.02, 0.36), (0.18, 0.38), (0.4, 0.33), (0.6, 0.44), (0.8, 0.36), (1.02, 0.34)], 30),
        ([(0.25, -0.02), (0.24, 0.3), (0.13, 0.66), (0.12, 1.02)], 18),
        ([(0.5, -0.02), (0.5, 0.36), (0.48, 0.7), (0.5, 1.02)], 18),
        ([(0.48, 0.66), (0.62, 0.77), (0.8, 0.7), (1.02, 0.67)], 18),
        ([(0.87, -0.02), (0.87, 0.35), (0.86, 0.7)], 14),
        ([(0.24, 0.68), (0.36, 0.66), (0.48, 0.67)], 14),
    ]
    for pts, wd in roads:
        road(pts, wd + 8, (120, 120, 118))
    for pts, wd in roads:
        road(pts, wd, (252, 252, 250))
    # lot rumah
    for x, y, hs, a, dark in HOUSES:
        cx, cy = P(x, y)
        for r in (1.0,):
            pw, ph = 0.031 * w * s * 1.15, 0.068 * h * s * 1.0
            c, q = math.cos(a), math.sin(a)
            quad = [(cx + ux * pw * c - uy * ph * q, cy + ux * pw * q + uy * ph * c) for ux, uy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
            d.polygon(quad, fill=(246, 246, 243))
            d.line([*quad, quad[0]], fill=(110, 110, 108), width=3 * s)
    text(d, P(0.03, 0.035), "Kampung", 44 * s, INK, 700)
    d.rectangle((8 * s, 8 * s, (w - 8) * s, (h - 8) * s), outline=(60, 60, 60), width=3 * s)
    return img.resize((w, h), Image.LANCZOS)


if __name__ == "__main__":
    build("/tmp/hero-atlas.png")
