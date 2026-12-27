import { cn } from "@/lib/cn";

/** Huruf N dibentuk dari jejak: titik awal (chat), garis, dan titik akhir (selesai). */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={cn("size-7", className)}>
      <path d="M7 25V9.5L25 22.5V7" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinejoin="round" />
      <circle cx="7" cy="25" r="4" fill="currentColor" />
      <circle cx="25" cy="7" r="4" fill="#2563eb" />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 text-navy", className)}>
      <LogoMark />
      <span className="text-base font-semibold tracking-tight">Nexa Commerce</span>
    </span>
  );
}
