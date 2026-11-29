import Link from "next/link";
import { ArrowRight, FileText } from "lucide-react";
import { profile } from "@/data/profile";

export function Hero() {
  return (
    <section id="top" className="relative overflow-hidden border-b border-border">
      <div
        className="pointer-events-none absolute inset-0 bg-grid opacity-[0.35] [mask-image:radial-gradient(ellipse_70%_60%_at_50%_0%,black,transparent)]"
        aria-hidden
      />
      <div className="relative mx-auto max-w-5xl px-6 pb-20 pt-36 sm:pt-44">
        <div className="grid items-center gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-6">
          <div>
            <p className="animate-rise mono-label mb-6 flex items-center gap-2 text-accent">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-accent" />
              {profile.role} · Canada
            </p>

            <h1
              className="animate-rise max-w-3xl text-balance text-4xl font-medium leading-[1.08] tracking-tight text-ink sm:text-6xl"
              style={{ animationDelay: "0.05s" }}
            >
              {profile.tagline}
            </h1>

            <p
              className="animate-rise mt-6 max-w-xl text-pretty text-base leading-relaxed text-ink-secondary sm:text-lg"
              style={{ animationDelay: "0.1s" }}
            >
              {profile.intro}
            </p>

            <div
              className="animate-rise mt-9 flex flex-wrap items-center gap-3"
              style={{ animationDelay: "0.15s" }}
            >
              <Link
                href="#work"
                className="group inline-flex items-center gap-2 rounded-md bg-accent px-5 py-2.5 text-sm font-medium text-accent-contrast transition-opacity hover:opacity-90"
              >
                Explore projects
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
              <a
                href={profile.links.resume}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-md border border-border-strong px-5 py-2.5 text-sm font-medium text-ink-secondary transition-colors hover:text-ink"
              >
                <FileText className="h-4 w-4" />
                View résumé
              </a>
            </div>
          </div>

          {/* The scroll companion (CharacterCompanion) renders the robot over
              this slot, then docks it to the corner as you scroll. */}
          <div id="robot-slot" className="relative hidden h-[440px] lg:block">
            <span className="robot-fallback absolute inset-0 flex items-center justify-center font-mono text-5xl font-medium text-ink-muted/40 sm:text-7xl">
              RP<span className="text-accent/60">.</span>
            </span>
            <span className="robot-hint pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap font-mono text-[0.625rem] tracking-widest text-ink-muted opacity-0">
              moves with your cursor
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
