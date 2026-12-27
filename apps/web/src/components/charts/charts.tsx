"use client";

import { useState, type ReactNode } from "react";
import { Bar, BarChart, CartesianGrid, Rectangle, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { cn } from "@/lib/cn";
import { dateLong, dateShort, number, rupiah, rupiahShort } from "@/lib/format";

/** Semua grafik bisa dibaca sebagai tabel, untuk pembaca layar dan untuk menyalin angka. */
export function ChartFrame({ title, summary, table, children, className }: { title: string; summary?: ReactNode; table: { head: string[]; rows: (string | number)[][] }; children: ReactNode; className?: string }) {
  const [asTable, setAsTable] = useState(false);
  return (
    <figure className={className}>
      <figcaption className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold">{title}</h2>
          {summary}
        </div>
        <button type="button" aria-pressed={asTable} onClick={() => setAsTable(!asTable)} className="-my-2 shrink-0 rounded-control py-2 text-sm text-muted underline-offset-4 hover:text-ink hover:underline">
          {asTable ? "Lihat grafik" : "Lihat tabel"}
        </button>
      </figcaption>
      {asTable ? (
        <div tabIndex={0} role="region" aria-label={`Tabel ${title}`} className="mt-4 relative max-h-72 overflow-auto border-y">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-canvas text-left text-body">
              <tr>{table.head.map((cell, index) => <th key={cell} scope="col" className={cn("px-3 py-2 font-medium", index > 0 && "text-right")}>{cell}</th>)}</tr>
            </thead>
            <tbody className="divide-y">
              {table.rows.map((row) => (
                <tr key={String(row[0])}>{row.map((cell, index) => <td key={index} className={cn("px-3 py-2", index > 0 && "text-right tnum")}>{cell}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        children
      )}
    </figure>
  );
}

export interface DailyPoint {
  date: string;
  value: number;
  count: number;
}

function DailyTooltip({ active, payload }: { active?: boolean; payload?: readonly { payload?: DailyPoint }[] }) {
  const point = payload?.[0]?.payload;
  if (!active || !point) return null;
  return (
    <div className="rounded-control bg-white px-3 py-2 text-sm shadow-float">
      <p className="text-muted">{dateLong(point.date)}</p>
      <p className="font-semibold tnum">{rupiah(point.value)}</p>
      <p className="text-body tnum">{point.count} pesanan lunas</p>
    </div>
  );
}

export function RevenueChart({ data, className }: { data: DailyPoint[]; className?: string }) {
  return (
    <div className={cn("h-60 w-full", className)} role="img" aria-label="Grafik batang pendapatan harian. Pilih Lihat tabel untuk angka lengkap.">
      <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 600, height: 240 }}>
        <BarChart data={data} margin={{ top: 8, right: 0, bottom: 0, left: 0 }} barCategoryGap={data.length > 40 ? 1 : "22%"} accessibilityLayer={false}>
          <CartesianGrid vertical={false} stroke="var(--color-line)" />
          <XAxis dataKey="date" tickFormatter={dateShort} tickLine={false} axisLine={{ stroke: "var(--color-line-strong)" }} tick={{ fill: "var(--color-muted)", fontSize: 12 }} minTickGap={28} />
          <YAxis tickFormatter={rupiahShort} tickLine={false} axisLine={false} width={64} tickCount={4} tick={{ fill: "var(--color-muted)", fontSize: 12 }} />
          <Tooltip content={<DailyTooltip />} cursor={{ fill: "var(--color-sunken)" }} isAnimationActive={false} />
          <Bar dataKey="value" fill="var(--color-chart-1)" maxBarSize={28} isAnimationActive={false} shape={<Rectangle radius={[3, 3, 0, 0]} />} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Batang mendatar dengan label langsung; cocok untuk peringkat. */
export function RankBars({ items, format = number }: { items: { label: string; value: number; note?: string; color?: string }[]; format?: (value: number) => string }) {
  const max = Math.max(1, ...items.map((item) => item.value));
  return (
    <ul className="space-y-3.5">
      {items.map((item) => (
        <li key={item.label} title={`${item.label}: ${format(item.value)}${item.note ? `, ${item.note}` : ""}`}>
          <div className="flex items-baseline justify-between gap-4 text-sm">
            <span className="min-w-0 truncate">{item.label}</span>
            <span className="shrink-0 tnum">
              <span className="font-medium">{format(item.value)}</span>
              {item.note && <span className="ml-2 text-muted">{item.note}</span>}
            </span>
          </div>
          <div className="mt-1.5 h-1.5 bg-sunken">
            <div className="h-full rounded-r-[3px]" style={{ width: `${(item.value / max) * 100}%`, background: item.color ?? "var(--color-chart-1)" }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
