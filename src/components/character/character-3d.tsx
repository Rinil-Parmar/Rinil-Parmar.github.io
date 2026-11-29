"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";

// Heavy three.js canvas is loaded only in the browser, only when mounted.
const CharacterScene = dynamic(() => import("./character-scene"), {
  ssr: false,
  loading: () => <Placeholder label="Loading…" />,
});

function Placeholder({ label }: { label: string }) {
  return (
    <div className="flex h-full w-full items-center justify-center">
      <span className="font-mono text-xs text-ink-muted">{label}</span>
    </div>
  );
}

export function Character3D({
  className,
  force = false,
  hint,
}: {
  className?: string;
  force?: boolean;
  hint?: string;
}) {
  const [enabled, setEnabled] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    // Shown on large screens with WebGL. Reduced motion doesn't hide the
    // character — it only disables the autonomous idle animation (the
    // cursor-follow is user-initiated, which reduced-motion permits).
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

    setReducedMotion(reduce);
    if (hasWebGL && (force || !smallScreen)) setEnabled(true);
  }, [force]);

  if (!enabled) {
    // Fallback (no WebGL, or small screen): a quiet branded mark, no 3D cost.
    return (
      <div className={className} aria-hidden role="presentation">
        <div className="flex h-full w-full items-center justify-center">
          <span className="font-mono text-5xl font-medium text-ink-muted/40 sm:text-7xl">
            RP<span className="text-accent/60">.</span>
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className={`relative ${className ?? ""}`} aria-hidden role="presentation">
      <CharacterScene reducedMotion={reducedMotion} />
      {hint && (
        <span className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap font-mono text-[0.625rem] tracking-widest text-ink-muted opacity-70">
          {hint}
        </span>
      )}
    </div>
  );
}
