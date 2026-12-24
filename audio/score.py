"""Muzik untuk "Play the story": gubahan asal dalam D minor, dimainkan dengan instrumen MuseScore_General.

Perlu: fluidsynth, ffmpeg, musescore-general-soundfont (apt), numpy, scipy, mido (pip).
Guna: python audio/score.py            -> public/audio/*.mp3
"""
import subprocess
import sys
import tempfile
from pathlib import Path

import mido
import numpy as np
from scipy import signal

SR = 44100
BPM = 116  # sama dengan BAR dalam lib/sound.ts
BEAT = 60 / BPM
BARS = 8
LOOP = BARS * 4 * BEAT
PAD = 0.25  # lebihan di dua hujung loop, sebab mp3 menambah senyap
FONT = "/usr/share/sounds/sf3/MuseScore_General_Full.sf3"
OUT = Path(__file__).resolve().parent.parent / "public" / "audio"
rng = np.random.default_rng(26)

STRINGS, TREMOLO, CELLO, BASS = 48, 44, 42, 43
HORN, TROMBONE, TUBA, TRUMPET, CHOIR = 60, 57, 58, 56, 52
TIMPANI, TAIKO, GLOCK, HARP = 47, 116, 9, 46
KIT = "kit"  # kit orkestra pada saluran 10


def render(parts, length):
    """parts: [(instrumen, isyarat, [(beat, nota, panjang, kuat)], pan)]. Pulangkan stereo."""
    mid = mido.MidiFile(ticks_per_beat=960)
    meta = mido.MidiTrack([mido.MetaMessage("set_tempo", tempo=mido.bpm2tempo(BPM))])
    mid.tracks.append(meta)
    free = [c for c in range(16) if c != 9]
    for prog, vol, notes, pan in parts:
        ch = 9 if prog == KIT else free.pop(0)
        events = [
            (0, mido.Message("program_change", channel=ch, program=48 if prog == KIT else prog)),
            (0, mido.Message("control_change", channel=ch, control=7, value=vol)),
            (0, mido.Message("control_change", channel=ch, control=10, value=pan)),
        ]
        for at, note, dur, vel in notes:
            t = max(0, int(at * 960))
            events.append((t + 1, mido.Message("note_on", channel=ch, note=note, velocity=int(np.clip(vel, 1, 127)))))
            events.append((t + 1 + int(dur * 960), mido.Message("note_off", channel=ch, note=note)))
        events.sort(key=lambda e: e[0])
        track, now = mido.MidiTrack(), 0
        for t, msg in events:
            track.append(msg.copy(time=t - now))
            now = t
        mid.tracks.append(track)
    with tempfile.TemporaryDirectory() as tmp:
        mid.save(f"{tmp}/a.mid")
        subprocess.run(
            ["fluidsynth", "-ni", "-q", "-g", "0.4", "-r", str(SR), "-R", "0", "-C", "0", "-O", "float", "-T", "raw",
             "-F", f"{tmp}/a.raw", FONT, f"{tmp}/a.mid"], check=True, capture_output=True)  # fmt: skip
        x = np.fromfile(f"{tmp}/a.raw", np.float32).reshape(-1, 2).astype(float)
    n = int(length * SR)
    return np.vstack([x[:n], np.zeros((max(0, n - len(x)), 2))])


def hall(x, wet=0.3, seconds=2.4):
    """Gema dewan: desir yang mereput, nada tinggi hilang dulu."""
    n = int(seconds * SR)
    t = np.arange(n) / SR
    ir = np.zeros((n, 2))
    for lo, hi, decay in ((150, 700, 1.0), (700, 2500, 0.75), (2500, 8000, 0.42)):
        sos = signal.butter(2, (lo, hi), "bandpass", fs=SR, output="sos")
        ir += signal.sosfilt(sos, rng.standard_normal((n, 2)), axis=0) * np.exp(-6.9 * t / (seconds * decay))[:, None]
    ir[: int(0.018 * SR)] = 0
    ir /= np.sqrt((ir**2).sum(0))
    y = np.stack([signal.fftconvolve(x[:, c], ir[:, c])[: len(x)] for c in (0, 1)], 1)
    return x + wet * y


def boom(length, seconds=1.4, top=95, low=36, level=0.6):
    """Hentakan sub, dengan herotan ringan supaya speaker kecil pun rasa."""
    t = np.arange(int(length * SR)) / SR
    freq = low + (top - low) * np.exp(-t * 14)
    y = np.sin(2 * np.pi * np.cumsum(freq) / SR) * np.exp(-t * 4.6 / seconds)
    return (np.tanh(y * 2.2) * level)[:, None] * np.ones(2)


def air(length, curve, freqs, level):
    """Desir yang bergerak. curve dan freqs: fungsi masa 0..1."""
    n = int(length * SR)
    x, y = rng.standard_normal((n, 2)), np.zeros((n, 2))
    step, win = 1024, signal.windows.hann(2048, sym=False)
    for i in range(0, n - 2048, step):
        spec = np.fft.rfft(x[i : i + 2048] * win[:, None], axis=0)
        f = np.fft.rfftfreq(2048, 1 / SR)
        mid = freqs(i / n)
        spec *= np.exp(-((np.log2(np.maximum(f, 1) / mid) / 0.8) ** 2))[:, None]
        y[i : i + 2048] += np.fft.irfft(spec, axis=0)
    env = curve(np.linspace(0, 1, n))
    return y / (np.abs(y).max() + 1e-9) * env[:, None] * level


def save(name, x, peak, rate):
    x = signal.sosfilt(signal.butter(2, 28, "highpass", fs=SR, output="sos"), x, axis=0)
    x = np.tanh(x / np.abs(x).max() * 1.35) / np.tanh(1.35) * peak
    OUT.mkdir(parents=True, exist_ok=True)
    subprocess.run(
        ["ffmpeg", "-y", "-loglevel", "error", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-",
         "-map_metadata", "-1", "-b:a", rate, str(OUT / f"{name}.mp3")],
        input=x.astype(np.float32).tobytes(), check=True)  # fmt: skip
    print(name, f"{len(x) / SR:.2f}s", (OUT / f"{name}.mp3").stat().st_size // 1024, "KB")


def loop(name, parts, peak, wet):
    """Main tiga pusingan dan ambil yang tengah, supaya gema bersambung tanpa jahitan."""
    thrice = [(p, v, [(a + r * BARS * 4, n, d, k) for r in range(3) for a, n, d, k in notes], pan) for p, v, notes, pan in parts]
    x = hall(render(thrice, LOOP * 3), wet)
    n, a, fade, pad = round(LOOP * SR), round(LOOP * SR), round(0.05 * SR), round(PAD * SR)
    once = x[a : a + n].copy()
    k = np.linspace(0, 1, fade)[:, None]
    once[-fade:] = once[-fade:] * np.sqrt(1 - k) + x[a - fade : a] * np.sqrt(k)  # hujung sambung ke permulaan
    save(name, np.vstack([once[-pad:], once, once[:pad]]), peak, "112k")


# Kunci: Dm Bb F C | Dm Bb Gm A
ROOTS = [38, 34, 41, 36, 38, 34, 43, 45]
CHORDS = [(62, 65, 69), (62, 65, 70), (60, 65, 69), (60, 64, 67), (62, 65, 69), (62, 65, 70), (62, 67, 70), (61, 64, 69)]


def pulse():
    low, mid, bass, pad = [], [], [], []
    for b in range(BARS):
        root, chord, at = ROOTS[b], CHORDS[b], b * 4
        figure = [root + 12, root + 12, root + 19, root + 12, root + 24, root + 12, root + 19, root + 12]
        for i in range(8):  # aksen 3+3+2
            v = 112 if i in (0, 3, 6) else 78
            low.append((at + i / 2, figure[i], 0.3, v))
            low.append((at + i / 2 + 0.25, figure[i], 0.2, v - 30))
            mid.append((at + i / 2, chord[(0, 1, 2, 1, 2, 1, 0, 1)[i]], 0.28, v - 18))
        bass.append((at, root, 3.9, 92))
        pad += [(at, n - 12, 3.95, 58) for n in chord]
    return [(CELLO, 105, low, 44), (STRINGS, 80, mid, 84), (BASS, 105, bass, 64), (STRINGS, 60, pad, 64)]


def drums():
    big, small, tim = [], [], []
    for b in range(BARS):
        at = b * 4
        big += [(at, 42, 1, 122), (at + 1.5, 42, 1, 96), (at + 3, 42, 1, 108)]
        small += [(at + i / 4, 50, 0.2, 38 + 26 * (i % 4 == 2)) for i in range(16) if i % 2 == 0 or b % 2]
        tim += [(at, ROOTS[b] + (0 if ROOTS[b] >= 38 else 12), 1, 84)]
        if b in (3, 7):  # isian ke bar seterusnya
            big += [(at + 3.25, 44, 0.5, 92), (at + 3.5, 46, 0.5, 104), (at + 3.75, 46, 0.5, 116)]
    return [(TAIKO, 118, big, 60), (TAIKO, 78, small, 80), (TIMPANI, 90, tim, 50), (KIT, 74, [(0, 49, 4, 88)], 64)]


THEME = [
    (0, 62, 1.5), (1.5, 65, 0.5), (2, 69, 2),
    (4, 70, 1.5), (5.5, 69, 0.5), (6, 65, 2),
    (8, 69, 1), (9, 67, 0.5), (9.5, 65, 0.5), (10, 72, 2),
    (12, 67, 3), (15, 69, 1),
    (16, 74, 2), (18, 72, 0.5), (18.5, 69, 0.5), (19, 65, 1),
    (20, 70, 1.5), (21.5, 72, 0.5), (22, 74, 2),
    (24, 70, 1), (25, 69, 1), (26, 67, 2),
    (28, 69, 3.9),
]  # fmt: skip


def theme():
    horn = [(a, n, d * 0.96, 104) for a, n, d in THEME]
    low = [(a, n - 12, d * 0.96, 92) for a, n, d in THEME]
    high = [(a, n + 12, d * 0.98, 70) for a, n, d in THEME if a >= 16]
    tuba = [(b * 4, ROOTS[b], 3.8, 78) for b in range(BARS)]
    choir = [(b * 4, n, 3.95, 64) for b in range(BARS) for n in CHORDS[b]]
    return [(HORN, 122, horn, 52), (TROMBONE, 92, low, 78), (STRINGS, 88, high, 64), (TUBA, 74, tuba, 64), (CHOIR, 70, choir, 64)]


def sec(s):
    return s / BEAT


def riser():
    """5 saat, puncaknya betul-betul di hujung (blok berkunci)."""
    n = 5.0
    climb = [50, 53, 57, 58, 60, 62, 64, 65, 67, 69]
    trem = [(sec(i * 0.5), p + o, sec(0.52), 62 + i * 6) for i, p in enumerate(climb) for o in (0, 12)]
    drone = [(0, 38, sec(n), 60), (0, 45, sec(n), 46), (sec(2.5), 50, sec(2.5), 84)]
    swell = [(sec(3.0), p, sec(2), 74) for p in (50, 57, 62)]
    t, hits = 0.6, []
    while t < n - 0.05:  # taiko makin laju
        hits.append((sec(t), 42 if len(hits) % 2 else 44, 0.5, 34 + 84 * (t / n) ** 1.6))
        t += 0.62 - 0.5 * (t / n)
    roll = [(sec(2.6 + i * 0.075), 45, 0.2, 24 + i * 2.7) for i in range(32)]
    x = render([(TREMOLO, 100, trem, 64), (BASS, 100, drone, 64), (TROMBONE, 84, swell, 60), (TAIKO, 112, hits, 64), (TIMPANI, 84, roll, 64)], n)
    grow = np.linspace(0, 1, len(x))[:, None]
    x = x * (0.45 + 0.55 * grow**1.3) + air(n, lambda u: u**3.2, lambda u: 260 * 2 ** (u * 4.2), 0.22)
    x = hall(x, 0.28)
    x[-int(0.02 * SR) :] *= np.linspace(1, 0, int(0.02 * SR))[:, None]
    save("riser", x, 0.62, "112k")


def hit():
    n = 4.0
    brass = [(0, p, sec(1.5), 124) for p in (38, 45, 50, 57)]
    parts = [
        (TROMBONE, 122, brass, 54), (TUBA, 120, [(0, 26, sec(1.6), 122), (0, 38, sec(1.6), 118)], 64),
        (HORN, 112, [(0, p, sec(1.4), 124) for p in (50, 57, 62)], 76),
        (TAIKO, 127, [(0, 36, 2, 127), (0, 42, 2, 127), (0.06, 44, 2, 118)], 64),
        (TIMPANI, 116, [(0, 38, 3, 125)], 64), (KIT, 100, [(0, 49, 5, 120), (0, 57, 5, 104)], 64),
    ]  # fmt: skip
    save("hit", hall(render(parts, n) + boom(n, 1.8, level=0.5), 0.42, 3) * tail(n, 1.4), 0.95, "128k")


def tail(n, fade):
    t = np.arange(int(n * SR)) / SR
    return np.clip((n - t) / fade, 0, 1)[:, None] ** 1.5


def tile():
    n = 1.6
    parts = [
        (GLOCK, 88, [(0, 86, 2, 104)], 74), (HARP, 118, [(0, 62, 2, 116), (0, 74, 2, 112)], 56),
        (STRINGS, 74, [(0, 62, 0.35, 116), (0, 74, 0.35, 108)], 64), (HORN, 84, [(0, 62, 0.4, 112)], 60),
        (TAIKO, 74, [(0, 48, 1, 88)], 64),
    ]  # fmt: skip
    save("tile", hall(render(parts, n), 0.4) * tail(n, 0.9), 0.6, "96k")


def thud():
    n = 1.4
    parts = [(TAIKO, 120, [(0, 40, 2, 104), (0.09, 45, 2, 76)], 64), (TIMPANI, 74, [(0, 38, 2, 84)], 64)]
    save("thud", hall(render(parts, n) + boom(n, 0.6, level=0.16), 0.36) * tail(n, 0.8), 0.6, "96k")


def whoosh():
    n = 1.5
    curve = lambda u: np.where(u < 0.3, (u / 0.3) ** 2.2, np.exp(-(u - 0.3) * 7))  # noqa: E731
    x = air(n, curve, lambda u: 300 * 2 ** (3.2 * np.sin(np.pi * min(1, u * 1.5))), 0.6)
    late = int(0.42 * SR)
    x[late:] += boom(n, 0.8, level=0.42)[: len(x) - late]
    save("whoosh", hall(x, 0.3) * tail(n, 0.6), 0.7, "96k")


def finale():
    """Mendarat pada noktah: D major, tiga hentakan naik."""
    n = 6.0
    a, b = sec(0.26), sec(0.52)
    chord = (50, 57, 62, 66, 69)
    parts = [
        (HORN, 124, [(0, 62, 0.45, 118), (a, 69, 0.45, 120), (b, 74, sec(3), 126), (b, 66, sec(3), 116)], 50),
        (TRUMPET, 92, [(0, 62, 0.4, 108), (a, 69, 0.4, 112), (b, 74, sec(2.8), 120), (b, 78, sec(2.8), 108)], 78),
        (TROMBONE, 116, [(0, 50, 0.45, 118), (a, 57, 0.45, 118)] + [(b, p, sec(3), 122) for p in chord[:3]], 60),
        (TUBA, 116, [(0, 38, 0.45, 118), (b, 26, sec(3), 120), (b, 38, sec(3), 118)], 64),
        (STRINGS, 100, [(b, p + 12, sec(3.4), 112) for p in chord], 64),
        (CHOIR, 104, [(b, p, sec(3.4), 116) for p in chord[1:]], 64),
        (TIMPANI, 118, [(0, 38, 0.5, 116), (a, 46, 0.5, 116), (b, 38, 3, 127)]
         + [(sec(0.75 + i * 0.07), 38, 0.2, 92 - i * 1.8) for i in range(26)], 64),
        (TAIKO, 124, [(0, 42, 1, 112), (a, 42, 1, 114), (b, 36, 3, 127), (b, 42, 3, 127)], 64),
        (KIT, 104, [(b, 49, 8, 124), (b, 57, 8, 112)], 64), (GLOCK, 76, [(b, 86, 4, 110), (b, 93, 4, 96)], 80),
    ]  # fmt: skip
    x = render(parts, n)
    late = int(0.52 * SR)
    x[late:] += boom(n, 2.2, level=0.45)[: len(x) - late]
    save("finale", hall(x, 0.42, 3.2) * tail(n, 2.2), 0.95, "128k")


ALL = {
    "pulse": lambda: loop("pulse", pulse(), 0.55, 0.26),
    "drums": lambda: loop("drums", drums(), 0.8, 0.3),
    "theme": lambda: loop("theme", theme(), 0.7, 0.36),
    "riser": riser, "hit": hit, "tile": tile, "thud": thud, "whoosh": whoosh, "finale": finale,
}  # fmt: skip
for key in sys.argv[1:] or ALL:
    ALL[key]()
