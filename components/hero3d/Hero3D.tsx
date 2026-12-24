"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { play, type Sound } from "@/lib/sound";
import type { HeroScene } from "./scene";
import { hasWebGL, savesData } from "./support";

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const between = (v: number, a: number, b: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

// 0 ke 1: kepingan jadi blok. 1 ke END: blok buka jadi 26 jubin. Sama dengan HERO_END dalam
// scene.ts, tapi ditulis di sini supaya three.js tak ikut masuk bundle pertama.
const END = 1.75;

// Bunyi ikut kemajuan scroll, sepadan dengan TIMELINE dan gelang cahaya jubin dalam scene.ts.
const CUES: [at: number, sound: Sound, step?: number][] = [
  [0.53, "settle"], // 25 kepingan duduk di tempatnya
  [0.905, "lock"], // kepingan terakhir masuk
  [1.38, "tick", 0],
  [1.425, "tick", 1],
  [1.47, "tick", 2],
  [1.515, "tick", 3],
  [1.56, "tick", 4],
];

// Hero ikut scroll. Teks dan gambar render Blender keluar dulu, adegan 3D dimuat kemudian.
// Tanpa JS atau dengan "reduce motion", CSS tunjuk dua skrin biasa dengan gambar pegun.
export default function Hero3D({
  intro,
  feed,
  proof,
  tiles,
}: {
  intro: ReactNode;
  feed: ReactNode;
  proof: ReactNode;
  tiles: { title: ReactNode; facts: ReactNode };
}) {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const artA = useRef<HTMLImageElement>(null);
  const artB = useRef<HTMLImageElement>(null);
  const artC = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const section = root.current;
    const view = stage.current;
    const surface = canvas.current;
    const a = artA.current;
    const b = artB.current;
    const c = artC.current;
    if (!section || !view || !surface || !a || !b || !c) return;

    const html = document.documentElement;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let scene: HeroScene | null = null;
    let loading = false;
    let disposed = false;
    let visible = false;
    let frame = 0;
    let shown = -1;
    let last = 0;

    const target = () => {
      const travel = section.offsetHeight - view.offsetHeight;
      return travel > 0 ? clamp(-section.getBoundingClientRect().top / travel) * END : 0;
    };

    const paint = (p: number) => {
      const out = 1 - between(p, 0.05, 0.27);
      const away = between(p, 1.02, 1.14);
      const into = between(p, 0.5, 0.64) * (1 - away);
      const last = between(p, 1.24, 1.4);
      view.style.setProperty("--intro", out.toFixed(3));
      view.style.setProperty("--proof", into.toFixed(3));
      view.style.setProperty("--swap", between(p, 0.28, 0.5).toFixed(3));
      view.toggleAttribute("data-intro-off", out < 0.02);
      view.style.setProperty("--open", between(p, 1.08, 1.3).toFixed(3));
      view.style.setProperty("--tiles", last.toFixed(3));
      view.toggleAttribute("data-proof-off", into < 0.02);
      view.toggleAttribute("data-tiles-off", last < 0.02);
    };

    const tick = (now: number) => {
      frame = 0;
      if (disposed || !visible || reduce.matches) return;
      const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
      last = now;
      const goal = target();
      const before = shown;
      // Kejar kedudukan scroll dengan lembut supaya roda tetikus tak nampak tersekat.
      shown = shown < 0 ? goal : shown + (goal - shown) * (1 - Math.exp(-dt * 9));
      if (Math.abs(goal - shown) < 0.0004) shown = goal;
      paint(shown);
      if (before >= 0) {
        for (const [at, sound, step] of CUES) if (before < at && shown >= at) play(sound, step);
      }
      scene?.render(shown, now / 1000);
      if (scene || shown !== goal) frame = requestAnimationFrame(tick);
    };

    const wake = () => {
      if (!frame && visible && !disposed) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    };

    const load = async () => {
      if (loading || disposed || reduce.matches || savesData() || !hasWebGL()) return;
      loading = true;
      try {
        const { createHeroScene } = await import("./scene");
        const made = await createHeroScene(surface, view, a, b, c, () => {
          // Konteks WebGL hilang: balik kepada gambar pegun.
          view.removeAttribute("data-live");
          scene = null;
        });
        if (disposed) {
          made.dispose();
          return;
        }
        scene = made;
        scene.render(Math.max(0, shown), performance.now() / 1000);
        view.setAttribute("data-live", "");
        wake();
        window.dispatchEvent(new Event("hero3d-ready"));
      } catch (error) {
        console.warn("Hero 3D tak dapat dimuat, gambar pegun dipakai.", error);
      }
    };

    const schedule = () => {
      if ("requestIdleCallback" in window) window.requestIdleCallback(load, { timeout: 1500 });
      else setTimeout(load, 300);
    };

    const onMotion = () => {
      html.classList.toggle("motion", !reduce.matches);
      if (reduce.matches) view.removeAttribute("data-live");
      else {
        if (scene) view.setAttribute("data-live", "");
        schedule();
        wake();
      }
    };

    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      wake();
    });
    seen.observe(view);

    const resize = new ResizeObserver(() => {
      scene?.resize();
      wake();
    });
    resize.observe(view);

    const onPointer = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const r = view.getBoundingClientRect();
      scene?.point(((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1);
    };

    window.addEventListener("scroll", wake, { passive: true });
    view.addEventListener("pointermove", onPointer);
    reduce.addEventListener("change", onMotion);
    if (document.readyState === "complete") schedule();
    else window.addEventListener("load", schedule, { once: true });

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      seen.disconnect();
      resize.disconnect();
      window.removeEventListener("scroll", wake);
      window.removeEventListener("load", schedule);
      view.removeEventListener("pointermove", onPointer);
      reduce.removeEventListener("change", onMotion);
      scene?.dispose();
    };
  }, []);

  return (
    <section className="hero3d" aria-labelledby="hero-heading" ref={root}>
      <div className="hero3d-stage" ref={stage}>
        <canvas className="hero3d-canvas" ref={canvas} aria-hidden="true" />
        <div className="hero3d-view hero3d-intro wrap">
          <div className="hero3d-copy">{intro}</div>
          <div className="hero3d-art">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              ref={artA}
              src="/3d/hero-scatter.webp"
              alt="Loose invoices, spreadsheets, chat messages and phones floating around a small yellow cube"
              width={1200}
              height={1200}
              fetchPriority="high"
            />
          </div>
        </div>
        <div className="hero3d-view hero3d-proof wrap">
          <div className="hero3d-feed">{feed}</div>
          <div className="hero3d-art">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              ref={artB}
              src="/3d/hero-block.webp"
              alt="The same pieces joined into one black block of 26 cubes around a glowing yellow core"
              width={1200}
              height={1200}
            />
          </div>
          {proof}
        </div>
        <div className="hero3d-view hero3d-tiles wrap">
          {tiles.title}
          <div className="hero3d-art">
            <picture>
              <source
                media="(max-width: 760px)"
                srcSet="/3d/hero-tiles-tall.webp"
                width={552}
                height={1200}
              />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                ref={artC}
                src="/3d/hero-tiles.webp"
                alt="The block opened into 26 yellow tiles, one for each branch, around the core"
                width={1200}
                height={480}
                loading="lazy"
              />
            </picture>
          </div>
          {tiles.facts}
        </div>
      </div>
    </section>
  );
}
