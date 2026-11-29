"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import type { PointerState } from "./character-scene";

const CharacterScene = dynamic(() => import("./character-scene"), { ssr: false });

// Base (unscaled) canvas size — scaled down via transform, which stays crisp.
const BASE_W = 420;
const BASE_H = 440;
const DOCK_H = 138; // docked widget height in px
const DOCK_SCALE = DOCK_H / BASE_H;
const DOCK_W = Math.round(BASE_W * DOCK_SCALE);
const MARGIN = 28;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smoothstep = (p: number) => p * p * (3 - 2 * p);

// What the robot "says" when docked and a section is in view.
const SECTIONS: { id: string; label: string }[] = [
  { id: "work", label: "This is my work" },
  { id: "experience", label: "My experience" },
  { id: "about", label: "A bit about me" },
  { id: "contact", label: "Let's get in touch" },
];

export function CharacterCompanion() {
  const [enabled, setEnabled] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [docked, setDocked] = useState(false);
  const [label, setLabel] = useState<string | null>(null);

  const wrapRef = useRef<HTMLDivElement>(null);
  const backingRef = useRef<HTMLDivElement>(null);
  const pointer = useRef<PointerState>({ x: 0, y: 0, pressed: false });
  const dockRef = useRef(0);
  const dockedRef = useRef(false);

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

  // Section-aware label (only used while docked).
  useEffect(() => {
    if (!enabled) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            const s = SECTIONS.find((x) => x.id === e.target.id);
            if (s) setLabel(s.label);
          }
        }
      },
      { rootMargin: "-45% 0px -45% 0px", threshold: 0 },
    );
    const els = SECTIONS.map((s) => document.getElementById(s.id)).filter(
      (el): el is HTMLElement => el !== null,
    );
    els.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [enabled]);

  // Window-driven pointer + deterministic scroll-dock loop.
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
    let shown = false;

    const tick = () => {
      const wrap = wrapRef.current;
      const slot = document.getElementById("robot-slot");
      if (wrap && slot) {
        const r = slot.getBoundingClientRect();
        const vh = window.innerHeight;
        const vw = window.innerWidth;

        // Dock is a pure function of scroll position — deterministic, so
        // scrolling up and down returns to the exact same size/position.
        const p = Math.min(Math.max(-r.top / (vh * 0.6), 0), 1);
        const dock = smoothstep(p);
        dockRef.current = dock;

        const heroScale = r.height / BASE_H;
        const heroX = r.left + (r.width - BASE_W * heroScale) / 2;
        const heroY = r.top;

        const dockX = vw - MARGIN - DOCK_W;
        const dockY = vh - MARGIN - DOCK_H;

        const tx = Math.round(lerp(heroX, dockX, dock));
        const ty = Math.round(lerp(heroY, dockY, dock));
        const ts = lerp(heroScale, DOCK_SCALE, dock);

        wrap.style.transform = `translate3d(${tx}px, ${ty}px, 0) scale(${ts})`;
        if (!shown) {
          wrap.style.opacity = "1";
          shown = true;
        }
        if (backingRef.current) backingRef.current.style.opacity = String(dock);

        const isDocked = dock > 0.85;
        if (isDocked !== dockedRef.current) {
          dockedRef.current = isDocked;
          setDocked(isDocked);
        }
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
    <>
      {/* Widget backing — fades in only when docked. */}
      <div
        ref={backingRef}
        aria-hidden
        className="pointer-events-none fixed z-20 rounded-[20px] border border-border bg-surface opacity-0"
        style={{ right: MARGIN, bottom: MARGIN, width: DOCK_W, height: DOCK_H }}
      />

      {/* Speech bubble — section-aware, only while docked. */}
      {docked && label && (
        <div
          className="pointer-events-none fixed z-30"
          style={{ right: MARGIN, bottom: MARGIN + DOCK_H + 12 }}
        >
          <div className="relative rounded-xl border border-border bg-surface px-3 py-2 text-xs font-medium text-ink shadow-lg">
            {label}
            <span className="absolute -bottom-1 right-6 h-2.5 w-2.5 rotate-45 border-b border-r border-border bg-surface" />
          </div>
        </div>
      )}

      {/* The 3D canvas — click-through, moves from hero to the corner. */}
      <div
        ref={wrapRef}
        aria-hidden
        className="pointer-events-none fixed left-0 top-0 z-30 opacity-0 [transform-origin:0_0]"
        style={{ width: BASE_W, height: BASE_H, willChange: "transform" }}
      >
        <CharacterScene reducedMotion={reduced} external={pointer} dockRef={dockRef} />
      </div>
    </>
  );
}
