"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { play } from "@/lib/sound";
import { hasWebGL, savesData } from "../hero3d/support";
import type { FlowScene } from "./scene";

// Bungkus semua bahagian selepas hero. Kandungan kekal HTML biasa yang boleh discroll,
// canvas melekat di belakang teks. Selagi 3D belum siap (atau tak boleh), gambar pegun dipakai.
export default function Flow3D({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const flow = root.current;
    const surface = canvas.current;
    if (!flow || !surface) return;
    const arts = [...flow.querySelectorAll<HTMLElement>("[data-art]")];
    const footer = flow.querySelector<HTMLElement>("[data-outro]");
    const block = flow.querySelector<HTMLElement>("[data-block]");
    const half = flow.querySelector<SVGElement>("[data-mark-top]");
    if (!arts.length || !footer || !block || !half) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let scene: FlowScene | null = null;
    let loading = false;
    let disposed = false;
    let visible = false;
    let paused = false;
    let frame = 0;
    let resume = 0;

    const live = (on: boolean) => {
      flow.toggleAttribute("data-live", on);
      if (!on) flow.removeAttribute("data-landed");
    };

    const tick = (now: number) => {
      frame = 0;
      if (disposed || paused || !visible || !scene || reduce.matches) return;
      const { landed } = scene.render(now / 1000);
      if (landed && !flow.hasAttribute("data-landed")) play("land");
      flow.toggleAttribute("data-landed", landed);
      frame = requestAnimationFrame(tick);
    };
    const wake = () => {
      if (!frame && !disposed) frame = requestAnimationFrame(tick);
    };

    const load = async () => {
      if (loading || disposed || reduce.matches || savesData() || !hasWebGL()) return;
      loading = true;
      try {
        const { createFlowScene } = await import("./scene");
        const made = await createFlowScene(
          surface,
          { items: arts.map((art) => ({ name: art.dataset.art ?? "", art })), footer, block, half },
          () => {
            live(false);
            scene = null;
          },
        );
        if (disposed) {
          made.dispose();
          return;
        }
        scene = made;
        scene.render(performance.now() / 1000);
        live(true);
        wake();
      } catch (error) {
        console.warn("Adegan 3D tak dapat dimuat, gambar pegun dipakai.", error);
      }
    };

    // Sedia sebaik hero siap, semasa skrin masih tenang. Kalau pelawat sampai dulu, muat terus.
    const early = () => {
      if ("requestIdleCallback" in window) window.requestIdleCallback(() => void load(), { timeout: 2000 });
      else setTimeout(() => void load(), 500);
    };
    window.addEventListener("hero3d-ready", early, { once: true });
    const near = new IntersectionObserver(([entry]) => entry.isIntersecting && void load(), {
      rootMargin: "120% 0px",
    });
    near.observe(flow);
    // Lukis hanya bila nampak, supaya hero tak berkongsi GPU dengan adegan di luar skrin.
    const seen = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (visible) wake();
      },
      { rootMargin: "15% 0px" },
    );
    seen.observe(flow);

    const resize = new ResizeObserver(() => scene?.resize());
    resize.observe(surface);

    const onPointer = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      scene?.point((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
    };

    const thaw = () => {
      paused = false;
      flow.querySelectorAll(".work-snap").forEach((s) => s.remove());
      flow.removeAttribute("data-frozen");
      if (scene) live(true);
      wake();
    };

    // Buka case study: bekukan objek jadi gambar di tempatnya, biar browser besarkan ke halaman baru.
    const onClick = (e: MouseEvent) => {
      const link = (e.target as Element).closest<HTMLAnchorElement>("a[data-case]");
      if (!link || !scene || !flow.hasAttribute("data-live")) return;
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const art = link.closest("article")?.querySelector<HTMLElement>("[data-art]");
      if (!art) return;
      const copy = scene.snapshot(art);
      copy.className = "work-snap";
      art.append(copy);
      paused = true;
      flow.setAttribute("data-frozen", "");
      live(false);
      window.clearTimeout(resume);
      resume = window.setTimeout(thaw, 4000); // kalau halaman baru tak jadi dibuka
    };

    const onMotion = () => {
      if (reduce.matches) live(false);
      else if (scene) {
        live(true);
        wake();
      } else void load();
    };

    flow.addEventListener("click", onClick, true);
    window.addEventListener("pointermove", onPointer, { passive: true });
    reduce.addEventListener("change", onMotion);
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      window.clearTimeout(resume);
      window.removeEventListener("hero3d-ready", early);
      near.disconnect();
      seen.disconnect();
      resize.disconnect();
      flow.removeEventListener("click", onClick, true);
      window.removeEventListener("pointermove", onPointer);
      reduce.removeEventListener("change", onMotion);
      scene?.dispose();
    };
  }, []);

  return (
    <div className="flow" ref={root}>
      <canvas className="flow-canvas" ref={canvas} aria-hidden="true" />
      {children}
    </div>
  );
}
