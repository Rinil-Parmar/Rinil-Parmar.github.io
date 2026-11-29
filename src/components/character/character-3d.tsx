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
}: {
  className?: string;
  force?: boolean;
}) {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    // Skip on small screens, when reduced motion is requested, or without WebGL.
    const smallScreen = window.matchMedia("(max-width: 767px)").matches;
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const hasWebGL = (() => {
      try {
        const c = document.createElement("canvas");
        return !!(
          c.getContext("webgl2") || c.getContext("webgl")
        );
      } catch {
        return false;
      }
    })();

    if (hasWebGL && (force || (!smallScreen && !reduceMotion))) setEnabled(true);
  }, [force]);

  if (!enabled) {
    // Graceful fallback: a quiet branded placeholder, no 3D cost.
    return (
      <div
        className={className}
        aria-hidden
        role="presentation"
      >
        <div className="flex h-full w-full items-center justify-center">
          <span className="font-mono text-5xl font-medium text-ink-muted/40 sm:text-7xl">
            RP<span className="text-accent/60">.</span>
          </span>
        </div>
      </div>
    );
  }

  return (
    <div
      className={className}
      aria-hidden
      role="presentation"
    >
      <CharacterScene />
    </div>
  );
}
