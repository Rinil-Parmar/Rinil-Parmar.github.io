"use client";

import { Component, useEffect, useRef, useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import type { PointerState } from "./character-scene";

const CharacterScene = dynamic(() => import("./character-scene"), { ssr: false });

// A decorative canvas must never take the rest of the portfolio down.
class SceneBoundary extends Component<{ children: ReactNode; onError: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onError(); }
  render() { return this.state.failed ? null : this.props.children; }
}

export function CharacterCompanion() {
  const [enabled, setEnabled] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [visible, setVisible] = useState(false);
  const [ready, setReady] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const pointer = useRef<PointerState>({ x: 0, y: 0, pressed: false });

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1024px)");
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let hasWebGL = false;
    try {
      const canvas = document.createElement("canvas");
      const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
      hasWebGL = !!gl;
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
    } catch { /* Keep the static mark when WebGL is unavailable. */ }
    const syncScreen = () => {
      setEnabled(desktop.matches && hasWebGL);
      setReady(false);
    };
    const syncMotion = () => setReduced(motion.matches);
    syncScreen();
    syncMotion();
    desktop.addEventListener("change", syncScreen);
    motion.addEventListener("change", syncMotion);
    return () => {
      desktop.removeEventListener("change", syncScreen);
      motion.removeEventListener("change", syncMotion);
    };
  }, []);

  useEffect(() => {
    const element = wrapRef.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!enabled || reduced || !visible) return;
    const reset = () => { pointer.current = { x: 0, y: 0, pressed: false }; };
    const move = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const rect = wrapRef.current?.getBoundingClientRect();
      if (!rect) return;
      pointer.current.x = Math.max(-1, Math.min(1, (event.clientX - rect.left - rect.width / 2) / (window.innerWidth / 2)));
      pointer.current.y = Math.max(-1, Math.min(1, -(event.clientY - rect.top - rect.height / 2) / (window.innerHeight / 2)));
    };
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("blur", reset);
    document.documentElement.addEventListener("pointerleave", reset);
    return () => {
      reset();
      window.removeEventListener("pointermove", move);
      window.removeEventListener("blur", reset);
      document.documentElement.removeEventListener("pointerleave", reset);
    };
  }, [enabled, reduced, visible]);

  return (
    <div ref={wrapRef} className="relative mx-auto hidden h-[360px] w-full max-w-[300px] lg:block" aria-hidden="true">
      <span className={`absolute inset-0 flex items-center justify-center font-mono text-7xl font-medium text-ink-muted/40 ${enabled && ready ? "invisible" : ""}`}>
        RP<span className="text-accent/60">.</span>
      </span>
      {enabled && (
        <SceneBoundary onError={() => setReady(false)}>
          <div className="pointer-events-none absolute inset-x-0 top-0 h-[330px]">
            <CharacterScene reducedMotion={reduced} external={pointer} active={visible} onReady={() => setReady(true)} />
          </div>
        </SceneBoundary>
      )}
      {enabled && ready && !reduced && (
        <span className="absolute bottom-0 inset-x-0 text-center font-mono text-[0.625rem] tracking-widest text-ink-muted">
          a little curiosity, built in
        </span>
      )}
    </div>
  );
}
