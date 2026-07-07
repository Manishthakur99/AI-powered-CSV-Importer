import { cn } from "@/lib/utils";
import type { AppStep } from "@/lib/types";

const STEPS: { key: AppStep; label: string }[] = [
  { key: "upload", label: "Upload" },
  { key: "preview", label: "Preview" },
  { key: "processing", label: "Processing" },
  { key: "results", label: "Results" },
];

export function Stepper({ current }: { current: AppStep }) {
  const currentIndex = STEPS.findIndex((s) => s.key === current);

  return (
    <div className="flex items-center gap-2">
      {STEPS.map((s, i) => (
        <div key={s.key} className="flex items-center gap-2">
          <div
            className={cn(
              "flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium transition-colors",
              i === currentIndex && "bg-cyan-400/15 text-cyan-300",
              i < currentIndex && "text-slate-500",
              i > currentIndex && "text-slate-600"
            )}
          >
            <span
              className={cn(
                "h-1.5 w-1.5 rounded-full",
                i <= currentIndex ? "bg-cyan-400" : "bg-slate-700"
              )}
            />
            {s.label}
          </div>
          {i < STEPS.length - 1 && <div className="h-px w-6 bg-slate-800" />}
        </div>
      ))}
    </div>
  );
}