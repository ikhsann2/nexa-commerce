import { cva, type VariantProps } from "class-variance-authority";
import { LoaderCircle } from "lucide-react";
import Link from "next/link";
import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

const button = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-control font-medium whitespace-nowrap transition-colors select-none disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary: "bg-brand text-white hover:bg-brand-strong",
        navy: "bg-navy text-white hover:bg-navy-soft",
        outline: "border border-line-strong bg-white text-ink hover:bg-canvas",
        ghost: "text-body hover:bg-sunken hover:text-ink",
        danger: "bg-danger text-white hover:bg-danger-ink",
        "danger-outline": "border border-line-strong bg-white text-danger-ink hover:bg-danger-soft",
        inverse: "bg-white text-navy hover:bg-sunken",
      },
      size: {
        sm: "h-9 px-3 text-sm md:h-8",
        md: "h-11 px-4 text-sm md:h-9",
        lg: "h-12 px-6 text-base",
        icon: "size-11 md:size-9",
      },
    },
    defaultVariants: { variant: "outline", size: "md" },
  },
);

type Variants = VariantProps<typeof button>;

export function Button({ className, variant, size, loading, children, disabled, type = "button", ...props }: ComponentProps<"button"> & Variants & { loading?: boolean }) {
  return (
    <button type={type} className={cn(button({ variant, size }), className)} disabled={disabled || loading} aria-busy={loading || undefined} {...props}>
      {loading && <LoaderCircle className="animate-spin" aria-hidden />}
      {children}
    </button>
  );
}

export function ButtonLink({ className, variant, size, ...props }: ComponentProps<typeof Link> & Variants) {
  return <Link className={cn(button({ variant, size }), className)} {...props} />;
}

/** Tombol ikon selalu wajib punya nama untuk pembaca layar. */
export function IconButton({ label, variant = "ghost", ...props }: Omit<ComponentProps<typeof Button>, "size" | "aria-label"> & { label: string }) {
  return <Button variant={variant} size="icon" aria-label={label} title={label} {...props} />;
}
