/**
 * Full-screen overlay shown for ~3 seconds while the captured image is
 * "scanned" — purely visual, matching the legacy Skinlytics scanner UI:
 * neon-green animated line, grid pattern, corner brackets.
 *
 * The component is purely declarative — the parent triggers the timer.
 */
export function FaceScannerOverlay({ imageSrc }: { imageSrc: string }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/90 backdrop-blur-sm"
      aria-live="polite"
    >
      <div className="flex flex-col items-center px-4">
        <div className="relative aspect-square w-[min(80vw,420px)] overflow-hidden rounded-3xl border border-scan-glow/40">
          <img
            src={imageSrc}
            alt="Scanning"
            className="absolute inset-0 h-full w-full object-cover"
          />

          {/* Animated scan line (CSS keyframe `scan-line` from tailwind config) */}
          <div className="pointer-events-none absolute left-0 right-0 z-10 h-1 animate-scan-line bg-gradient-to-b from-scan-glow/0 via-scan-glow to-scan-glow/0 shadow-[0_0_24px_4px_rgba(139,255,107,0.55)]" />

          {/* Grid overlay */}
          <div
            className="pointer-events-none absolute inset-0 z-10 opacity-30"
            style={{
              backgroundImage:
                "linear-gradient(rgba(139,255,107,0.4) 1px, transparent 1px), linear-gradient(90deg, rgba(139,255,107,0.4) 1px, transparent 1px)",
              backgroundSize: "40px 40px",
            }}
          />

          {/* Corner brackets */}
          {([
            "top-3 left-3 border-t-2 border-l-2",
            "top-3 right-3 border-t-2 border-r-2",
            "bottom-3 left-3 border-b-2 border-l-2",
            "bottom-3 right-3 border-b-2 border-r-2",
          ] as const).map((cls, i) => (
            <span
              key={i}
              className={`absolute z-20 h-8 w-8 border-scan-glow ${cls}`}
            />
          ))}
        </div>
        <p className="mt-6 font-serif text-2xl font-bold text-white">
          Scanning skin<span className="ml-1 inline-block animate-pulse">…</span>
        </p>
      </div>
    </div>
  );
}
