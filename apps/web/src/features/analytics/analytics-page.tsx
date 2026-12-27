"use client";

import { ChartFrame, RankBars, RevenueChart } from "@/components/charts/charts";
import { DateRange, useDateRange } from "@/components/date-range";
import { CHANNEL, PageHeader } from "@/components/ui/display";
import { Async } from "@/components/ui/states";
import { channelRevenue, conversion, dailyRevenue, productSales, revenueOrders, sumTotals, type Range } from "@/domain/metrics";
import type { Channel, Order, Product } from "@/domain/types";
import { useResource } from "@/hooks/use-data";
import { dateShort, number, rupiah } from "@/lib/format";

export function AnalyticsPage() {
  const dateRange = useDateRange("30");
  const orders = useResource("orders");
  const products = useResource("products");
  return (
    <>
      <PageHeader title="Analitik" description="Pendapatan dihitung pada tanggal lunas, tanpa pesanan yang dananya dikembalikan." actions={<DateRange {...dateRange} />} />
      <Async queries={[orders, products]}>{(list, catalog) => <AnalyticsView orders={list} products={catalog} range={dateRange.range} />}</Async>
    </>
  );
}

const section = "px-4 py-7 sm:px-6 lg:px-8";

function AnalyticsView({ orders, products, range }: { orders: Order[]; products: Product[]; range: Range }) {
  const paid = revenueOrders(orders, range);
  const daily = dailyRevenue(orders, range);
  const sales = productSales(paid);
  const channels = channelRevenue(paid);
  const total = sumTotals(paid);
  const funnel = conversion(orders, range);
  const slow = products.filter((product) => product.status === "active").map((product) => sales.find((row) => row.name === product.name) ?? { name: product.name, qty: 0, revenue: 0 }).sort((a, b) => a.qty - b.qty).slice(0, 5);
  const buyers = new Map<string, number>();
  for (const order of paid) buyers.set(order.customerId, (buyers.get(order.customerId) ?? 0) + 1);
  const repeat = [...buyers.values()].filter((count) => count > 1).length;
  const byAi = paid.filter((order) => order.createdBy.type === "ai");
  const share = (value: number, of: number) => (of ? `${Math.round((value / of) * 100)}%` : "0%");
  const steps = [["Draf dibuat", funnel.created], ["Disetujui pelanggan", funnel.confirmed], ["Dibayar", funnel.paid], ["Selesai", funnel.done]] as const;

  return (
    <div className="border-t">
      <section className={section}>
        <ChartFrame title="Pendapatan harian" summary={<p className="mt-1 text-sm text-body"><span className="font-semibold text-ink tnum">{rupiah(total)}</span> dari {number(paid.length)} pesanan</p>} table={{ head: ["Tanggal", "Pesanan", "Pendapatan"], rows: daily.map((day) => [dateShort(day.date), day.count, rupiah(day.value)]) }}>
          <RevenueChart data={daily} className="mt-5 h-72" />
        </ChartFrame>
      </section>

      <section className={`${section} border-t`}>
        <h2 className="font-semibold">Dari draf sampai selesai</h2>
        <p className="mt-0.5 text-sm text-muted">Pesanan yang dibuat dalam rentang ini. Pesanan terbaru mungkin belum sempat selesai.</p>
        <ol className="mt-6 grid gap-6 sm:grid-cols-4 sm:gap-3">
          {steps.map(([label, value]) => (
            <li key={label}>
              <div className="h-2 bg-sunken sm:h-3"><div className="h-full bg-chart-1" style={{ width: share(value, funnel.created) }} /></div>
              <p className="mt-2.5 text-2xl font-semibold tracking-tight tnum">{number(value)}</p>
              <p className="text-sm">{label}</p>
              <p className="text-xs text-muted">{share(value, funnel.created)} dari draf</p>
            </li>
          ))}
        </ol>
      </section>

      <div className="grid border-t lg:grid-cols-2">
        <section className={`${section} lg:border-r`}>
          <h2 className="font-semibold">Penjualan produk</h2>
          <div className="mt-5">{sales.length ? <RankBars format={rupiah} items={sales.map((row) => ({ label: row.name, value: row.revenue, note: `${row.qty} terjual` }))} /> : <p className="text-sm text-muted">Belum ada penjualan.</p>}</div>
        </section>
        <div className="divide-y max-lg:border-t">
          <section className={section}>
            <h2 className="font-semibold">Pendapatan per kanal</h2>
            <div className="mt-5"><RankBars format={rupiah} items={(Object.keys(channels) as Channel[]).map((channel) => ({ label: CHANNEL[channel].label, value: channels[channel], note: share(channels[channel], total), color: CHANNEL[channel].color }))} /></div>
          </section>
          <section className={section}>
            <h2 className="font-semibold">Pembelian ulang</h2>
            <p className="mt-3 text-2xl font-semibold tracking-tight tnum">{share(repeat, buyers.size)}</p>
            <p className="text-sm text-muted">{repeat} dari {buyers.size} pembeli memesan lebih dari sekali dalam rentang ini.</p>
          </section>
          <section className={section}>
            <h2 className="font-semibold">Pesanan yang dibuat AI</h2>
            <p className="mt-3 text-2xl font-semibold tracking-tight tnum">{share(byAi.length, paid.length)}</p>
            <p className="text-sm text-muted">{byAi.length} pesanan lunas bernilai {rupiah(sumTotals(byAi))} berawal dari draf AI.</p>
          </section>
          <section className={section}>
            <h2 className="font-semibold">Paling sedikit terjual</h2>
            <ul className="mt-3 divide-y text-sm">{slow.map((row) => <li key={row.name} className="flex justify-between py-2.5"><span>{row.name}</span><span className="text-body tnum">{row.qty} terjual</span></li>)}</ul>
          </section>
        </div>
      </div>
    </div>
  );
}
