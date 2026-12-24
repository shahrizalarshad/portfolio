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


if __name__ == "__main__":
    build("/tmp/hero-atlas.png")
