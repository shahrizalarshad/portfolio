"use client";

import { buildUp, play as playSound, prepareSound, setMood, startSound, stopSound, type Mood } from "@/lib/sound";
import { useEffect, useRef, useState } from "react";

type State = "idle" | "playing" | "ended";
type Stop = { y: number; hold: number; mood: Mood };

const SECONDS_PER_SCREEN = 1.9;
const LOCKED = 0.905 / 1.75; // bila blok berkunci, sama dengan CUES dalam Hero3D.tsx
const LABEL: Record<State, string> = { idle: "Play", playing: "Pause", ended: "Play again" };

const CASE_LINK = 'a[href^="/work/"]';

const pageEnd = () => document.documentElement.scrollHeight - window.innerHeight;

// Tempat berhenti sekejap supaya sempat dibaca. Dikira semula setiap kali perlu,
// sebab tinggi skrin telefon berubah bila bar alamat hilang.
function findStops(): Stop[] {
  const stops: Stop[] = [];
  const screen = window.innerHeight;
  const topOf = (el: Element) => el.getBoundingClientRect().top + window.scrollY;

  // Bahagian yang melekat: q ialah kemajuan 0 ke 1 dalam bahagian itu.
  const pinned = (section: string, stage: string, mood: Mood, holds: [q: number, hold: number][]) => {
    const el = document.querySelector<HTMLElement>(section);
    const inner = el?.querySelector<HTMLElement>(stage);
    if (!el || !inner) return;
    for (const [q, hold] of holds) {
      stops.push({ y: topOf(el) + (el.offsetHeight - inner.offsetHeight) * q, hold, mood });
    }
  };
  // Bahagian biasa: tengah skrin, atau atas dan bawah kalau lebih tinggi daripada skrin.
  const plain = (selector: string, hold: number, mood: Mood) => {
    document.querySelectorAll<HTMLElement>(selector).forEach((el) => {
      const spare = el.offsetHeight - screen;
      if (spare > screen * 0.25) stops.push({ y: topOf(el), hold, mood }, { y: topOf(el) + spare, hold, mood });
      else stops.push({ y: topOf(el) + spare / 2, hold, mood });
    });
  };

  pinned(".hero3d", ".hero3d-stage", "drive", [
    [0.54, 2.6],
    [1, 2.6],
  ]);
  plain(".work-item", 2.4, "hero");
  plain("#services", 2.6, "calm");
  plain("#about", 3, "calm");
  pinned(".outro", ".outro-stage", "hero", [[0.4, 1.6]]);
  stops.push({ y: pageEnd(), hold: 0, mood: "closing" });

  const end = pageEnd();
  return stops.map((s) => ({ ...s, y: Math.min(end, Math.max(0, s.y)) })).sort((a, b) => a.y - b.y);
}

const travelTime = (distance: number) =>
  Math.max(1, (Math.abs(distance) / window.innerHeight) * SECONDS_PER_SCREEN);

// Main sendiri: laman scroll dari satu adegan ke adegan seterusnya. Pelawat sentiasa menang,
// jadi roda, sentuhan, papan kekunci atau scrollbar terus menghentikannya.
export default function StoryPlayer() {
  const button = useRef<HTMLButtonElement>(null);
  const toggle = useRef<() => void>(() => {});
  const [state, setState] = useState<State>("idle");
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const starter = document.querySelector<HTMLButtonElement>("[data-story-play]");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let playing = false;
    let frame = 0;
    let last = 0;
    let started = 0;
    let expected = 0;
    let from = 0;
    let index = 0; // hentian yang dituju
    let elapsed = 0;
    let waiting = 0;
    let lock: WakeLockSentinel | null = null;

    const atEnd = () => window.scrollY >= pageEnd() - 4;
    const go = (y: number) => {
      window.scrollTo({ top: y, behavior: "instant" });
      expected = window.scrollY;
    };

    const stop = (tail = 0) => {
      if (!playing) return;
      playing = false;
      cancelAnimationFrame(frame);
      void lock?.release().catch(() => {});
      lock = null;
      stopSound(tail);
      setState(atEnd() ? "ended" : "idle");
    };

    // Hentian seterusnya yang cukup jauh, supaya tak bergerak sikit-sikit.
    const aim = () => {
      const stops = findStops();
      from = window.scrollY;
      elapsed = 0;
      index = stops.findIndex((s) => s.y > from + window.innerHeight * 0.15);
      if (index < 0) index = stops.length - 1;
      const distance = stops[index].y - from;
      const hero = document.querySelector<HTMLElement>(".hero3d");
      const locked = hero ? (hero.offsetHeight - window.innerHeight) * LOCKED : 0;
      if (index === 0 && from < locked) {
        // Songsangan lengkung scroll dalam tick: berapa lama sampai blok berkunci.
        const share = Math.min(1, (locked - from) / distance);
        buildUp((travelTime(distance) * Math.acos(1 - 2 * share)) / Math.PI + 0.1);
      } else setMood(stops[index].mood);
    };

    const tick = (now: number) => {
      if (!playing) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (Math.abs(window.scrollY - expected) > 6) return stop(); // scrollbar ditarik
      if (waiting > 0) {
        waiting -= dt;
        if (waiting <= 0) aim();
      } else {
        const next = findStops()[index];
        const distance = next.y - from;
        const length = travelTime(distance);
        elapsed += dt;
        const t = Math.min(1, elapsed / length);
        go(from + distance * (0.5 - Math.cos(Math.PI * t) / 2));
        if (t === 1) {
          if (!next.hold) {
            playSound("land"); // kalau 3D tak hidup, tiada pendaratan yang memulakannya
            return stop(7.5); // penutup berbunyi sampai habis
          }
          waiting = next.hold;
        }
      }
      frame = requestAnimationFrame(tick);
    };

    const play = () => {
      if (playing || reduce.matches) return;
      if (atEnd()) go(0);
      playing = true;
      startSound();
      expected = window.scrollY;
      waiting = 0;
      started = last = performance.now();
      aim();
      setState("playing");
      frame = requestAnimationFrame(tick);
      // Tanpa sentuhan, skrin telefon boleh padam di tengah jalan.
      void navigator.wakeLock
        ?.request("screen")
        .then((l) => {
          if (playing) lock = l;
          else void l.release();
        })
        .catch(() => {});
    };
    toggle.current = () => (playing ? stop() : play());

    const onStart = (e: MouseEvent) => {
      play();
      // Butang dalam hero akan hilang, jadi pengguna papan kekunci dipindahkan ke butang jeda.
      if (e.detail === 0) {
        setShown(true);
        window.setTimeout(() => button.current?.focus({ preventScroll: true }), 300); // selepas butang kelihatan
      }
    };
    const ours = (e: Event) => e.target instanceof Node && !!button.current?.contains(e.target);
    const onTouch = (e: Event) => {
      if (ours(e)) return;
      // Buka case study dari cerita: biar bunyi hidup sekejap untuk klik yang menyusul.
      stop(e.target instanceof Element && e.target.closest(CASE_LINK) ? 1.5 : 0);
    };
    const onWheel = () => {
      // Baki luncuran trackpad sebelum butang ditekan tidak dikira.
      if (performance.now() - started > 300) stop();
    };
    const onKey = (e: KeyboardEvent) => {
      if (["Shift", "Control", "Alt", "Meta"].includes(e.key)) return;
      if (ours(e) && (e.key === "Enter" || e.key === " ")) return;
      stop();
    };
    const narrow = window.matchMedia("(max-width: 760px)");
    const story = document.querySelector<HTMLElement>(".hero3d");
    let seen = window.scrollY;
    let up = true;
    const onScroll = () => {
      const y = window.scrollY;
      if (Math.abs(y - seen) > 8) {
        up = y < seen;
        seen = y;
      }
      // Di telefon butang ini duduk atas teks, jadi ia berundur semasa membaca ke bawah
      // dan muncul semula bila scroll ke atas, di hujung laman, atau bila difokus.
      const reading = narrow.matches && !up && !atEnd() && y > (story?.offsetHeight ?? 0) - window.innerHeight;
      setShown(playing || (y > window.innerHeight * 0.3 && (!reading || document.activeElement === button.current)));
      if (!playing) setState(atEnd() ? "ended" : "idle");
    };

    const onOpenCase = (e: MouseEvent) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (e.target instanceof Element && e.target.closest(CASE_LINK)) playSound("whoosh");
    };
    const onMotion = () => stop();
    const onHide = () => {
      if (document.hidden) stop();
    };
    const onNear = () => {
      if (!reduce.matches) void prepareSound().catch(() => {});
    };

    onScroll();
    document.addEventListener("click", onOpenCase);
    document.addEventListener("visibilitychange", onHide);
    starter?.addEventListener("pointerenter", onNear);
    starter?.addEventListener("click", onStart);
    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("touchstart", onTouch, { passive: true });
    window.addEventListener("pointerdown", onTouch);
    window.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScroll, { passive: true });
    reduce.addEventListener("change", onMotion);
    return () => {
      if (playing) stopSound();
      playing = false;
      document.removeEventListener("click", onOpenCase);
      document.removeEventListener("visibilitychange", onHide);
      starter?.removeEventListener("pointerenter", onNear);
      cancelAnimationFrame(frame);
      void lock?.release().catch(() => {});
      starter?.removeEventListener("click", onStart);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouch);
      window.removeEventListener("pointerdown", onTouch);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onScroll);
      reduce.removeEventListener("change", onMotion);
    };
  }, []);

  return (
    <button
      type="button"
      className="story-toggle"
      data-shown={shown || undefined}
      ref={button}
      onClick={() => toggle.current()}
    >
      <PlayIcon playing={state === "playing"} />
      <span className="story-label">{LABEL[state]}</span>
    </button>
  );
}

export function PlayIcon({ playing = false }: { playing?: boolean }) {
  return (
    <svg viewBox="0 0 12 12" width="12" height="12" fill="currentColor" aria-hidden="true">
      <path d={playing ? "M2 1h3v10H2zM7 1h3v10H7z" : "M2 .5 11 6l-9 5.5z"} />
    </svg>
  );
}
