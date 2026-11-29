"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import type { PointerState } from "./character-scene";

const CharacterScene = dynamic(() => import("./character-scene"), { ssr: false });

// Base (unscaled) canvas size. The element is scaled down via transform, which
// keeps it crisp. Height matches the hero slot (h-[440px]).
const BASE_W = 420;
const BASE_H = 440;
const DOCK_SIZE = 168; // docked widget size in px
const MARGIN = 22;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smoothstep = (p: number) => p * p * (3 - 2 * p);

export function CharacterCompanion() {
  const [enabled, setEnabled] = useState(false);
  const [reduced, setReduced] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const pointer = useRef<PointerState>({ x: 0, y: 0, pressed: false });

  // Decide whether to run (desktop + WebGL). Reduced motion is allowed.
  useEffect(() => {
    const smallScreen = window.matchMedia("(max-width: 1023px)").matches;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const hasWebGL = (() => {
      try {
        const c = document.createElement("canvas");
        return !!(c.getContext("webgl2") || c.getContext("webgl"));
      } catch {
        return false;
      }
    })();
    setReduced(reduce);
    if (hasWebGL && !smallScreen) {
      setEnabled(true);
      document.documentElement.classList.add("has-robot");
    }
    return () => document.documentElement.classList.remove("has-robot");
  }, []);

  // Window-driven pointer + scroll-dock animation loop.
  useEffect(() => {
    if (!enabled) return;

    const onMove = (e: PointerEvent) => {
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    const onDown = () => (pointer.current.pressed = true);
    const onUp = () => (pointer.current.pressed = false);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });

    let raf = 0;
    let first = true;
    const cur = { x: 0, y: 0, s: 1 };

    const tick = () => {
      const wrap = wrapRef.current;
      const slot = document.getElementById("robot-slot");
      if (wrap && slot) {
        const r = slot.getBoundingClientRect();
        const vh = window.innerHeight;
        const vw = window.innerWidth;

        // Dock progress: 0 while the hero slot is in view, 1 once scrolled past.
        const p = Math.min(Math.max(-r.top / (vh * 0.6), 0), 1);
        const dock = smoothstep(p);

        // In-hero target: fit the robot's height to the slot, centered.
        const heroScale = r.height / BASE_H;
        const heroX = r.left + (r.width - BASE_W * heroScale) / 2;
        const heroY = r.top;

        // Docked target: a small widget in the bottom-right corner.
        const dockScale = DOCK_SIZE / BASE_H;
        const dockX = vw - MARGIN - BASE_W * dockScale;
        const dockY = vh - MARGIN - BASE_H * dockScale;

        const tx = lerp(heroX, dockX, dock);
        const ty = lerp(heroY, dockY, dock);
        const ts = lerp(heroScale, dockScale, dock);

        if (first) {
          cur.x = tx;
          cur.y = ty;
          cur.s = ts;
          first = false;
          wrap.style.opacity = "1";
        } else {
          cur.x = lerp(cur.x, tx, 0.18);
          cur.y = lerp(cur.y, ty, 0.18);
          cur.s = lerp(cur.s, ts, 0.18);
        }

        wrap.style.transform = `translate3d(${cur.x}px, ${cur.y}px, 0) scale(${cur.s})`;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div
      ref={wrapRef}
      aria-hidden
      className="pointer-events-none fixed left-0 top-0 z-30 opacity-0 [transform-origin:0_0]"
      style={{ width: BASE_W, height: BASE_H, willChange: "transform" }}
    >
      <CharacterScene reducedMotion={reduced} external={pointer} />
    </div>
  );
}
