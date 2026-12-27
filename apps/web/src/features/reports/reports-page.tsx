"use client";

import { Download, FileSearch, Printer } from "lucide-react";
import { useState } from "react";
import { DateRange, useDateRange } from "@/components/date-range";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/display";
import { Select } from "@/components/ui/form";
import { Async, EmptyState } from "@/components/ui/states";
import { useResource } from "@/hooks/use-data";
import { useQueryState } from "@/hooks/use-query-state";
import { cn } from "@/lib/cn";
import { download, toCsv } from "@/lib/csv";
import { dateLong, rupiah, toDateInput } from "@/lib/format";
import { buildReport, REPORTS, reportTotal, type ReportId } from "./build-report";

const PREVIEW = 50;

export function ReportsPage() {
  const [value, setValue] = useQueryState("jenis", "penjualan");
  const id: ReportId = value in REPORTS ? (value as ReportId) : "penjualan";
  const dateRange = useDateRange("30");
  const [expanded, setExpanded] = useState(false);
  const orders = useResource("orders");
  const products = useResource("products");
  const customers = useResource("customers");
  const runs = useResource("runs");
  const settings = useResource("settings");
  const choose = (next: string) => { setValue(next); setExpanded(false); };
  const info = REPORTS[id];
  return (
    <>
      <div className="no-print"><PageHeader title="Laporan" description="Pilih laporan, periksa isinya, lalu unduh untuk Excel atau simpan sebagai PDF." /></div>
      <div className="grid border-t lg:grid-cols-[16rem_minmax(0,1fr)]">
        <nav aria-label="Jenis laporan" className="no-print border-r py-3 max-lg:hidden">
          <ul>{(Object.keys(REPORTS) as ReportId[]).map((key) => <li key={key}><button type="button" aria-current={key === id || undefined} onClick={() => choose(key)} className={cn("w-full px-8 py-2.5 text-left text-sm -outline-offset-2", key === id ? "bg-canvas font-medium shadow-[inset_2px_0_0_var(--color-navy)]" : "text-body hover:text-ink")}>{REPORTS[key].title}</button></li>)}</ul>
        </nav>
        <section className="min-w-0">
          <div className="no-print flex flex-wrap items-center gap-2 px-4 py-4 sm:px-6 lg:px-8">
            <Select aria-label="Jenis laporan" value={id} onChange={(event) => choose(event.target.value)} wrapperClassName="w-full sm:w-52 lg:hidden">{(Object.keys(REPORTS) as ReportId[]).map((key) => <option key={key} value={key}>{REPORTS[key].title}</option>)}</Select>
            {info.dated && <DateRange {...dateRange} />}
          </div>
          <Async queries={[orders, products, customers, runs, settings]}>
            {(orderList, productList, customerList, runList, store) => {
              const report = buildReport(id, { orders: orderList, products: productList, customers: customerList, runs: runList }, dateRange.range);
              const rows = expanded ? report.rows : report.rows.slice(0, PREVIEW);
              const isNumber = (index: number) => typeof report.rows[0]?.[index] === "number";
              const print = () => { setExpanded(true); setTimeout(() => window.print(), 80); };
              return (
                <>
                  <header className="flex flex-wrap items-end justify-between gap-4 px-4 pb-5 sm:px-6 lg:px-8">
                    <div>
                      <p className="hidden text-sm print:block">{store.storeName} (data demo)</p>
                      <h2 className="text-lg font-semibold tracking-tight">{info.title}</h2>
                      <p className="mt-0.5 text-sm text-muted">{info.dated && `${dateLong(dateRange.range.from)} sampai ${dateLong(dateRange.range.to)}. `}{report.summary}{id === "penjualan" && `, ${rupiah(reportTotal(orderList, dateRange.range))}`}.</p>
                    </div>
                    <div className="no-print flex gap-2 max-sm:w-full max-sm:[&>*]:flex-1">
                      <Button disabled={!report.rows.length} onClick={() => download(`laporan-${id}-${toDateInput(new Date())}.csv`, toCsv(report.head, report.rows))}><Download />Unduh CSV</Button>
                      <Button disabled={!report.rows.length} onClick={print}><Printer />Simpan PDF</Button>
                    </div>
                  </header>
                  {report.rows.length ? (
                    <>
                      <div tabIndex={0} role="region" aria-label={`Isi laporan ${info.title}`} className="relative overflow-x-auto border-y -outline-offset-2">
                        <table className="w-full min-w-max text-sm">
                          <thead><tr className="border-b bg-canvas text-left text-body">{report.head.map((cell, index) => <th key={cell} scope="col" className={cn("px-3 py-2.5 font-medium first:pl-4 last:pr-4 sm:first:pl-6 sm:last:pr-6 lg:first:pl-8 lg:last:pr-8", isNumber(index) && "text-right")}>{cell}</th>)}</tr></thead>
                          <tbody className="divide-y">{rows.map((row, position) => <tr key={position}>{row.map((cell, index) => <td key={index} className={cn("px-3 py-2.5 first:pl-4 last:pr-4 sm:first:pl-6 sm:last:pr-6 lg:first:pl-8 lg:last:pr-8", isNumber(index) && "text-right tnum")}>{report.money.includes(index) ? rupiah(Number(cell)) : cell}</td>)}</tr>)}</tbody>
                        </table>
                      </div>
                      {report.rows.length > rows.length && <div className="no-print px-4 py-4 text-center"><Button variant="ghost" onClick={() => setExpanded(true)}>Tampilkan semua {report.rows.length} baris</Button></div>}
                    </>
                  ) : <EmptyState icon={FileSearch} title="Tidak ada data pada rentang ini">Pilih rentang waktu yang lebih panjang.</EmptyState>}
                </>
              );
            }}
          </Async>
        </section>
      </div>
    </>
  );
}
