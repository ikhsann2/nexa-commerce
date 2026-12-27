import { CircleAlert, CircleCheck, CircleDashed, CircleDot, CircleSlash, CircleX, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import type { Channel, OrderStatus, ProductKind } from "@/domain/types";
import { STATUS_LABEL } from "@/domain/orders";
import { cn } from "@/lib/cn";

export type Tone = "neutral" | "brand" | "success" | "warning" | "danger";

const TONE: Record<Tone, { box: string; icon: string; Icon: LucideIcon }> = {
  neutral: { box: "bg-sunken text-body", icon: "text-muted", Icon: CircleDashed },
  brand: { box: "bg-brand-soft text-brand-strong", icon: "text-brand", Icon: CircleDot },
  success: { box: "bg-success-soft text-success-ink", icon: "text-success", Icon: CircleCheck },
  warning: { box: "bg-warning-soft text-warning-ink", icon: "text-warning-ink", Icon: CircleAlert },
  danger: { box: "bg-danger-soft text-danger-ink", icon: "text-danger", Icon: CircleX },
};

/** Status selalu memakai ikon dan kata, tidak pernah warna saja. */
export function Badge({ tone = "neutral", icon, children, className }: { tone?: Tone; icon?: LucideIcon | false; children: ReactNode; className?: string }) {
  const Icon = icon === false ? null : (icon ?? TONE[tone].Icon);
  return (
    <span className={cn("inline-flex h-6 items-center gap-1.5 rounded-full px-2 text-xs font-medium whitespace-nowrap", TONE[tone].box, className)}>
      {Icon && <Icon className={cn("size-3.5", TONE[tone].icon)} aria-hidden />}
      {children}
    </span>
  );
}

const ORDER_TONE: Record<OrderStatus, Tone> = {
  pending: "neutral",
  awaiting_payment: "warning",
  paid: "brand",
  processing: "brand",
  shipped: "brand",
  completed: "success",
  cancelled: "neutral",
  refunded: "danger",
};

export function OrderBadge({ status }: { status: OrderStatus }) {
  return (
    <Badge tone={ORDER_TONE[status]} icon={status === "cancelled" ? CircleSlash : undefined}>
      {STATUS_LABEL[status]}
    </Badge>
  );
}

export function Avatar({ name, className }: { name: string; className?: string }) {
  const initials = name.split(" ").slice(0, 2).map((part) => part[0]).join("");
  return (
    <span aria-hidden className={cn("grid size-9 shrink-0 place-items-center rounded-full bg-sunken text-xs font-semibold text-body", className)}>
      {initials}
    </span>
  );
}

/** Ikon kanal gambar sendiri, bukan logo merek. */
export const CHANNEL: Record<Channel, { label: string; color: string }> = {
  whatsapp: { label: "WhatsApp", color: "var(--color-chart-1)" },
  instagram: { label: "Instagram", color: "var(--color-chart-2)" },
  website: { label: "Website", color: "var(--color-chart-3)" },
};

export function ChannelTag({ channel, className }: { channel: Channel; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-sm text-body", className)}>
      <span aria-hidden className="size-2 rounded-full" style={{ background: CHANNEL[channel].color }} />
      {CHANNEL[channel].label}
    </span>
  );
}

const SHAPES: Record<ProductKind, ReactNode> = {
  gamis: <path d="M19 9h10l3 3 6 9-4 3-3-4 4 20H13l4-20-3 4-4-3 6-9 3-3Z" />,
  tunik: <path d="M19 10h10l4 3 6 9-4 3-3-4 1 15H15l1-15-3 4-4-3 6-9 4-3Z" />,
  hijab: <path d="M24 8c8 0 12 6 12 13 0 6 2 11 5 16-6 3-11 4-17 4S13 40 7 37c3-5 5-10 5-16 0-7 4-13 12-13Z" />,
  mukena: <path d="M24 7c7 0 10 5 11 11l6 21H7l6-21c1-6 4-11 11-11Z" />,
  celana: <path d="M15 9h18l5 31H27l-3-19-3 19H10l5-31Z" />,
  outer: <path d="M18 9h12l4 3 6 11-4 3-3-5 2 18H25V14h-2v25H13l2-18-3 5-4-3 6-11 4-3Z" />,
  koko: <path d="M19 10h10l5 3 6 10-4 3-4-4v15H16V22l-4 4-4-3 6-10 5-3Z" />,
  ciput: <path d="M24 12c9 0 14 7 14 17 0 3-2 5-5 5H15c-3 0-5-2-5-5 0-10 5-17 14-17Z" />,
};

/** Siluet produk dengan warna kain sebenarnya, dipakai saat foto belum diunggah. */
export function ProductThumb({ kind, hex, photo, name, className }: { kind: ProductKind; hex: string; photo?: string; name: string; className?: string }) {
  if (photo) {
    // eslint-disable-next-line @next/next/no-img-element -- foto berupa data URL dari perangkat pengguna
    return <img src={photo} alt={name} className={cn("size-11 shrink-0 rounded-control object-cover", className)} />;
  }
  return (
    <span aria-hidden className={cn("block size-11 shrink-0 overflow-hidden rounded-control bg-sunken", className)}>
      <svg viewBox="0 0 48 48" className="size-full" fill={hex} stroke="#101828" strokeOpacity="0.18" strokeWidth="0.75" strokeLinejoin="round">
        {SHAPES[kind]}
      </svg>
    </span>
  );
}

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4 px-4 pt-6 pb-5 sm:px-6 lg:px-8">
      <div className="min-w-0">
        <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-sm text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

/** Judul bagian di dalam halaman, dengan tindakan di sisi kanan. */
export function SectionHeader({ title, description, action, className }: { title: string; description?: string; action?: ReactNode; className?: string }) {
  return (
    <div className={cn("flex items-start justify-between gap-4", className)}>
      <div className="min-w-0">
        <h2 className="text-base font-semibold">{title}</h2>
        {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
      </div>
      {action}
    </div>
  );
}

/** Pasangan keterangan dan nilai. */
export function Facts({ items, className }: { items: [label: string, value: ReactNode][]; className?: string }) {
  return (
    <dl className={cn("grid grid-cols-[minmax(7rem,auto)_1fr] gap-x-4 gap-y-2.5 text-sm", className)}>
      {items.map(([label, value]) => (
        <div key={label} className="contents">
          <dt className="text-muted">{label}</dt>
          <dd className="min-w-0 break-words text-ink">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Notice({ tone = "neutral", title, children, action, className }: { tone?: Tone; title?: string; children?: ReactNode; action?: ReactNode; className?: string }) {
  const { box, icon, Icon } = TONE[tone];
  return (
    <div className={cn("flex flex-wrap items-start gap-x-3 gap-y-3 rounded-control px-4 py-3 text-sm", box, className)}>
      <Icon className={cn("mt-0.5 size-4 shrink-0", icon)} aria-hidden />
      <div className="min-w-0 flex-1 basis-56">
        {title && <p className="font-medium">{title}</p>}
        {children}
      </div>
      {action}
    </div>
  );
}
