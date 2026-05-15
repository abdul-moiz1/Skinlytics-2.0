import { useEffect, useState } from "react";
import { Brain, Lightbulb, Search } from "lucide-react";

/**
 * Full-screen "Analyzing Your Skin" loader. Three steps activate
 * sequentially at 0ms / 1200ms / 2400ms (matches legacy main.js).
 * The parent ensures the loader is visible for at least 5 seconds
 * even if the upload mutation finishes earlier.
 */
const STEPS = [
  { icon: <Search className="h-5 w-5" />, text: "Scanning image..." },
  { icon: <Brain className="h-5 w-5" />, text: "Detecting conditions..." },
  { icon: <Lightbulb className="h-5 w-5" />, text: "Generating recommendations..." },
];

export function AnalysisLoaderOverlay() {
  const [active, setActive] = useState(0);

  useEffect(() => {
    const t1 = window.setTimeout(() => setActive(1), 1200);
    const t2 = window.setTimeout(() => setActive(2), 2400);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, []);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/90 backdrop-blur-sm"
      aria-live="polite"
    >
      <div className="mx-4 max-w-md text-center">
        {/* Concentric rings */}
        <div className="relative mx-auto h-32 w-32">
          <div className="absolute inset-0 animate-ping rounded-full border-2 border-sage/40" />
          <div className="absolute inset-3 animate-pulse rounded-full border-2 border-sage/60" />
          <div className="absolute inset-6 rounded-full border-2 border-sage" />
          <div className="absolute inset-0 flex items-center justify-center">
            <Brain className="h-10 w-10 text-sage" />
          </div>
        </div>

        <h2 className="mt-8 font-serif text-3xl font-bold text-white">
          Analyzing Your Skin
        </h2>
        <p className="mt-3 text-white/75">
          Our AI is examining your skin for conditions and recommendations…
        </p>

        <div className="mt-8 space-y-3 text-left">
          {STEPS.map((step, idx) => {
            const isActive = idx === active;
            const isCompleted = idx < active;
            return (
              <div
                key={idx}
                className={
                  "flex items-center gap-3 rounded-xl border px-4 py-3 transition-all duration-300 " +
                  (isActive
                    ? "border-sage bg-sage/15 text-white"
                    : isCompleted
                      ? "border-sage/40 bg-white/5 text-white/80"
                      : "border-white/10 text-white/40")
                }
              >
                <span
                  className={
                    "flex h-8 w-8 shrink-0 items-center justify-center rounded-full " +
                    (isActive || isCompleted ? "bg-sage text-white" : "bg-white/10")
                  }
                >
                  {step.icon}
                </span>
                <span className="text-sm font-medium">{step.text}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
