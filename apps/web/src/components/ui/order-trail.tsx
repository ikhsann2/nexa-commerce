import { TRAIL, trailProgress } from "@/domain/orders";
import type { OrderStatus } from "@/domain/types";
import { cn } from "@/lib/cn";

/**
 * Jejak pesanan: elemen khas NEXA. Garis lurus dengan lima perhentian dari chat sampai selesai.
 * Perhentian terisi berarti sudah dilewati; cincin menandai posisi sekarang.
 */
export function OrderTrail({ status, size = "sm", className }: { status: OrderStatus; size?: "sm" | "lg"; className?: string }) {
  const progress = trailProgress(status);
  if (progress === 0) {
    return size === "sm" ? <span className={cn("block h-0.5 w-24 bg-line", className)} aria-hidden /> : null;
  }
  const label = `${progress} dari ${TRAIL.length} tahap selesai: ${TRAIL[progress - 1]}`;
  if (size === "sm") {
    return (
      <span role="img" aria-label={label} className={cn("flex w-24 items-center", className)}>
        {TRAIL.map((stop, index) => (
          <span key={stop} className={cn("flex items-center", index > 0 && "flex-1")}>
            {index > 0 && <span className={cn("h-0.5 flex-1", index < progress ? "bg-navy" : "bg-line-strong")} />}
            <span className={cn("size-1.5 rounded-full", index < progress - 1 ? "bg-navy" : index === progress - 1 ? "size-2.5 bg-brand" : "bg-line-strong")} />
          </span>
        ))}
      </span>
    );
  }
  return <TrailSteps progress={progress} className={className} />;
}

/** Versi besar dengan nama perhentian. Dipakai di detail pesanan dan landing page. */
export function TrailSteps({ progress, className, inverse }: { progress: number; className?: string; inverse?: boolean }) {
  return (
    <ol className={cn("flex", className)}>
      {TRAIL.map((stop, index) => {
        const done = index < progress;
        const current = index === progress - 1;
        return (
          <li key={stop} aria-current={current ? "step" : undefined} className="relative min-w-0 flex-1 text-center">
            {index > 0 && (
              <span
                aria-hidden
                className={cn(
                  "absolute top-[7px] right-1/2 left-[-50%] mx-2 h-0.5 transition-colors duration-300",
                  done ? (inverse ? "bg-brand-light" : "bg-navy") : inverse ? "bg-navy-line" : "bg-line-strong",
                )}
              />
            )}
            <span
              aria-hidden
              className={cn(
                "relative inline-block size-4 rounded-full border-2 transition-colors duration-300",
                current ? "border-brand bg-brand ring-4 ring-brand/20" : done ? (inverse ? "border-brand-light bg-brand-light" : "border-navy bg-navy") : inverse ? "border-navy-line bg-navy" : "border-line-strong bg-white",
              )}
            />
            <span className={cn("mt-1 block text-xs sm:text-sm", done ? (inverse ? "text-white" : "font-medium text-ink") : inverse ? "text-line-strong" : "text-muted")}>{stop}</span>
          </li>
        );
      })}
    </ol>
  );
}
