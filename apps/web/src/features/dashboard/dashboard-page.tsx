"use client";

import { Banknote, ChevronRight, CircleCheck, FileCheck2, Hand, MessageSquareText, PackageOpen, Receipt } from "lucide-react";
import Link from "next/link";
import { ChartFrame, RankBars, RevenueChart } from "@/components/charts/charts";
import { DateRange, useDateRange } from "@/components/date-range";
import { CHANNEL, Badge, PageHeader, SectionHeader } from "@/components/ui/display";
import { Async, EmptyState, Skeleton } from "@/components/ui/states";
import type { AttentionItem } from "@/domain/attention";
import { channelRevenue, conversion, dailyRevenue, percentChange, previousRange, productSales, revenueOrders, sumTotals, within, type Range } from "@/domain/metrics";
import type { AgentRun, Channel, Customer, Order, OrderStatus } from "@/domain/types";
import { useAttention } from "@/hooks/use-attention";
import { useResource } from "@/hooks/use-data";
import { cn } from "@/lib/cn";
import { ago, dateLong, dateShort, number, rupiah } from "@/lib/format";

export function DashboardPage() {
  const dateRange = useDateRange("30");
  const orders = useResource("orders");
  const customers = useResource("customers");
  const runs = useResource("runs");
  const attention = useAttention();
  return (
    <>
      <PageHeader title="Ringkasan" description={dateLong(new Date())} actions={<DateRange {...dateRange} />} />
      <Async queries={[orders, customers, runs]} skeleton={<DashboardSkeleton />}>
        {(orderList, customerList, runList) => (
          <>
            <Pipeline orders={orderList} />
            <div className="grid xl:grid-cols-[minmax(0,1fr)_22.5rem]">
              <div className="min-w-0 xl:border-r">
                <Revenue orders={orderList} customers={customerList} range={dateRange.range} />
                <div className="grid border-t lg:grid-cols-2">
                  <TopProducts orders={orderList} range={dateRange.range} />
                  <Channels orders={orderList} range={dateRange.range} />
                </div>
              </div>
              <div className="max-xl:grid max-xl:border-t md:max-xl:grid-cols-2">
                <Attention items={attention} />
                <Activity runs={runList} />
              </div>
            </div>
          </>
        )}
      </Async>
    </>
  );
}

const STAGES: { status: OrderStatus; label: string; hint: string }[] = [
  { status: "pending", label: "Menunggu setuju", hint: "Draf dari chat" },
  { status: "awaiting_payment", label: "Menunggu bayar", hint: "Stok ditahan" },
  { status: "paid", label: "Siap dikemas", hint: "Sudah lunas" },
  { status: "processing", label: "Dikemas", hint: "Di gudang" },
  { status: "shipped", label: "Dikirim", hint: "Dalam perjalanan" },
];

/** Jejak pesanan versi seluruh toko: di mana setiap pesanan berada sekarang. */
function Pipeline({ orders }: { orders: Order[] }) {
  return (
    <section aria-label="Posisi pesanan sekarang" className="border-y bg-canvas">
      <ol className="flex overflow-x-auto px-4 no-scrollbar sm:px-6 lg:px-8">
        {STAGES.map((stage, index) => {
          const count = orders.filter((order) => order.status === stage.status).length;
          return (
            <li key={stage.status} className="relative min-w-32 flex-1">
              <Link href={`/orders?status=${stage.status}`} className="group block pt-5 pr-3 pb-4 -outline-offset-4">
                <span aria-hidden className="flex items-center">
                  <span className={cn("size-3 shrink-0 rounded-full", count ? "bg-navy group-hover:bg-brand" : "border-2 border-line-strong bg-canvas")} />
                  {index < STAGES.length - 1 && <span className="ml-2 h-0.5 flex-1 bg-line-strong" />}
                </span>
                <span className="mt-3 block text-2xl font-semibold tracking-tight tnum">{count}</span>
                <span className="block text-sm font-medium group-hover:text-brand-strong">{stage.label}</span>
                <span className="block text-xs text-muted">{stage.hint}</span>
              </Link>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function Delta({ value }: { value: number | null }) {
  if (value === null) return <span className="text-muted">Belum ada pembanding</span>;
  return <span className={value >= 0 ? "text-success-ink" : "text-danger-ink"}>{value >= 0 ? "Naik" : "Turun"} {Math.abs(value)}%</span>;
}

function Revenue({ orders, customers, range }: { orders: Order[]; customers: Customer[]; range: Range }) {
  const paid = revenueOrders(orders, range);
  const before = revenueOrders(orders, previousRange(range));
  const total = sumTotals(paid);
  const daily = dailyRevenue(orders, range);
  const funnel = conversion(orders, range);
  const stats: [string, string, string][] = [
    ["Pesanan lunas", number(paid.length), `${number(before.length)} periode lalu`],
    ["Rata-rata pesanan", paid.length ? rupiah(Math.round(total / paid.length)) : "–", "Termasuk ongkir"],
    ["Pelanggan baru", number(customers.filter((customer) => within(customer.createdAt, range)).length), "Chat pertama"],
    ["Konversi", funnel.created ? `${Math.round((funnel.paid / funnel.created) * 100)}%` : "–", "Dibayar dari yang dibuat"],
  ];
  return (
    <section className="px-4 py-6 sm:px-6 lg:px-8">
      <ChartFrame
        title="Pendapatan"
        summary={
          <>
            <p className="mt-1 text-3xl font-semibold tracking-tight tnum">{rupiah(total)}</p>
            <p className="mt-1 text-sm text-muted"><Delta value={percentChange(total, sumTotals(before))} /> dari periode sebelumnya</p>
          </>
        }
        table={{ head: ["Tanggal", "Pesanan", "Pendapatan"], rows: daily.map((day) => [dateShort(day.date), day.count, rupiah(day.value)]) }}
      >
        <RevenueChart data={daily} className="mt-5" />
      </ChartFrame>
      <dl className="mt-6 grid grid-cols-2 gap-y-5 border-t pt-5 sm:grid-cols-4 sm:divide-x">
        {stats.map(([label, value, note]) => (
          <div key={label} className="sm:px-5 sm:first:pl-0">
            <dt className="text-sm text-muted">{label}</dt>
            <dd className="mt-0.5 text-lg font-semibold tracking-tight tnum">{value}</dd>
            <dd className="text-xs text-muted">{note}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function TopProducts({ orders, range }: { orders: Order[]; range: Range }) {
  const top = productSales(revenueOrders(orders, range)).slice(0, 5);
  return (
    <section className="px-4 py-6 sm:px-6 lg:border-r lg:px-8">
      <SectionHeader title="Produk terlaris" action={<Link href="/analytics" className="text-sm text-brand-strong underline-offset-4 hover:underline">Lihat semua</Link>} />
      {top.length ? <div className="mt-5"><RankBars items={top.map((row) => ({ label: row.name, value: row.revenue, note: `${row.qty} terjual` }))} format={rupiah} /></div> : <p className="mt-4 text-sm text-muted">Belum ada penjualan pada rentang ini.</p>}
    </section>
  );
}

function Channels({ orders, range }: { orders: Order[]; range: Range }) {
  const totals = channelRevenue(revenueOrders(orders, range));
  const sum = Object.values(totals).reduce((a, b) => a + b, 0);
  return (
    <section className="px-4 py-6 max-lg:border-t sm:px-6 lg:px-8">
      <SectionHeader title="Kanal penjualan" />
      {sum ? (
        <div className="mt-5">
          <RankBars format={rupiah} items={(Object.keys(totals) as Channel[]).map((channel) => ({ label: CHANNEL[channel].label, value: totals[channel], note: `${Math.round((totals[channel] / sum) * 100)}%`, color: CHANNEL[channel].color }))} />
          <p className="mt-5 text-sm text-muted">Instagram dan website masih contoh. Keduanya direncanakan untuk Versi 1.0.</p>
        </div>
      ) : <p className="mt-4 text-sm text-muted">Belum ada penjualan pada rentang ini.</p>}
    </section>
  );
}

const ATTENTION_ICON = { handoff: Hand, approval: FileCheck2, payment: Banknote, transfer: Receipt, stock: PackageOpen, suggestion: MessageSquareText } as const;

function Attention({ items }: { items?: AttentionItem[] }) {
  return (
    <section className="py-6 xl:border-b">
      <SectionHeader title="Perlu tindakan" description={items?.length ? `${items.length} hal menunggu keputusan manusia` : undefined} className="px-4 sm:px-6" />
      {!items ? (
        <div className="mt-4 space-y-4 px-6">{[1, 2, 3].map((key) => <Skeleton key={key} className="h-9" />)}</div>
      ) : items.length === 0 ? (
        <EmptyState icon={CircleCheck} title="Semua sudah ditangani" className="py-10">AI akan memanggil Anda bila ada yang memerlukan keputusan.</EmptyState>
      ) : (
        <ul className="mt-3">
          {items.slice(0, 7).map((item) => {
            const Icon = ATTENTION_ICON[item.kind];
            return (
              <li key={item.id}>
                <Link href={item.href} className="group flex items-start gap-3 px-4 py-2.5 -outline-offset-2 hover:bg-canvas sm:px-6">
                  <Icon className="mt-0.5 size-4.5 shrink-0 text-warning-ink" strokeWidth={1.75} aria-hidden />
                  <span className="min-w-0 flex-1 text-sm">
                    <span className="block font-medium">{item.title}</span>
                    <span className="block text-muted">{item.detail}</span>
                  </span>
                  <ChevronRight className="mt-0.5 size-4 shrink-0 text-control group-hover:text-ink" aria-hidden />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

const OUTCOME = {
  success: { tone: "success", label: "Berhasil" },
  handoff: { tone: "warning", label: "Ke petugas" },
  blocked: { tone: "neutral", label: "Ditolak" },
  error: { tone: "danger", label: "Gagal" },
} as const;

function Activity({ runs }: { runs: AgentRun[] }) {
  return (
    <section className="py-6 max-xl:border-t md:max-xl:border-t-0 md:max-xl:border-l">
      <SectionHeader title="Aktivitas AI" className="px-4 sm:px-6" action={<Link href="/agents?tab=riwayat" className="text-sm text-brand-strong underline-offset-4 hover:underline">Riwayat</Link>} />
      <ul className="mt-3">
        {runs.slice(0, 6).map((run) => (
          <li key={run.id} className="flex items-start justify-between gap-3 px-4 py-2 text-sm sm:px-6">
            <span className="min-w-0">
              <span className="block">{run.summary}</span>
              <span className="block text-xs text-muted">{ago(run.at)}</span>
            </span>
            <Badge tone={OUTCOME[run.outcome].tone}>{OUTCOME[run.outcome].label}</Badge>
          </li>
        ))}
      </ul>
    </section>
  );
}

function DashboardSkeleton() {
  return (
    <div role="status" aria-label="Memuat ringkasan" className="space-y-8 border-t px-4 py-6 sm:px-6 lg:px-8">
      <div className="grid grid-cols-3 gap-6 md:grid-cols-5">{[1, 2, 3, 4, 5].map((key) => <Skeleton key={key} className="h-16" />)}</div>
      <Skeleton className="h-9 w-56" />
      <Skeleton className="h-56" />
    </div>
  );
}
