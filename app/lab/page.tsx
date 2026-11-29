import type { Metadata } from "next";
import { Character3D } from "@/components/character/character-3d";

export const metadata: Metadata = {
  title: "Lab",
  robots: { index: false, follow: false },
};

export default function LabPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col items-center justify-center px-6 py-16">
      <span className="mono-label text-accent">Prototype</span>
      <h1 className="mt-3 text-2xl font-medium text-ink">3D character test</h1>
      <p className="mt-2 max-w-md text-center text-sm text-ink-secondary">
        Move your cursor around — the character should follow it. Press and hold
        to make it focus. Resize below 768px to see the fallback.
      </p>

      <div className="mt-10 h-[460px] w-full max-w-xl rounded-xl border border-border bg-surface-2">
        <Character3D className="h-full w-full" force />
      </div>
    </main>
  );
}
