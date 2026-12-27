"use client";

import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, ChevronsUpDown } from "lucide-react";
import { useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { number } from "@/lib/format";
import { IconButton } from "./button";

export interface Column<T> {
  key: string;
  header: string;
  cell: (row: T) => ReactNode;
  sort?: (row: T) => string | number;
  align?: "right";
  /** Kelas tambahan, misalnya "hidden xl:table-cell" untuk kolom sekunder. */
  className?: string;
}

interface DataTableProps<T> {
  label: string;
  rows: T[];
  columns: Column<T>[];
  rowKey: (row: T) => string;
  /** Tampilan satu baris di ponsel. */
  mobile: (row: T) => ReactNode;
  onOpen?: (row: T) => void;
  empty: ReactNode;
  pageSize?: number;
}

/** Tabel di layar lebar, daftar di ponsel. Pengurutan dan halaman sudah termasuk. */
export function DataTable<T>({ label, rows, columns, rowKey, mobile, onOpen, empty, pageSize = 12 }: DataTableProps<T>) {
  const [sort, setSort] = useState<{ key: string; desc: boolean } | null>(null);
  const [page, setPage] = useState(0);
  const pages = Math.max(1, Math.ceil(rows.length / pageSize));
  const current = Math.min(page, pages - 1);

  if (!rows.length) return <>{empty}</>;

  const accessor = sort && columns.find((column) => column.key === sort.key)?.sort;
  const sorted = accessor
    ? [...rows].sort((a, b) => {
        const [left, right] = [accessor(a), accessor(b)];
        const order = typeof left === "number" && typeof right === "number" ? left - right : String(left).localeCompare(String(right), "id");
        return sort.desc ? -order : order;
      })
    : rows;
  const visible = sorted.slice(current * pageSize, (current + 1) * pageSize);

  return (
    <div>
      <table className="hidden w-full text-sm md:table">
        <caption className="sr-only">{label}</caption>
        <thead>
          <tr className="border-y bg-canvas text-left text-body">
            {columns.map((column) => {
              const active = sort?.key === column.key;
              const Icon = !active ? ChevronsUpDown : sort.desc ? ArrowDown : ArrowUp;
              return (
                <th key={column.key} scope="col" aria-sort={active ? (sort.desc ? "descending" : "ascending") : undefined} className={cn("h-9 px-3 font-medium first:pl-6 last:pr-6 lg:first:pl-8 lg:last:pr-8", column.align === "right" && "text-right", column.className)}>
                  {column.sort ? (
                    <button type="button" onClick={() => { setSort({ key: column.key, desc: active ? !sort.desc : true }); setPage(0); }} className="inline-flex items-center gap-1 rounded-control hover:text-ink">
                      {column.header}
                      <Icon className={cn("size-3.5", !active && "text-control")} aria-hidden />
                    </button>
                  ) : (
                    column.header
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {visible.map((row) => (
            <tr key={rowKey(row)} onClick={onOpen && (() => onOpen(row))} className={cn("border-b", onOpen && "cursor-pointer hover:bg-canvas")}>
              {columns.map((column, index) => (
                <td key={column.key} className={cn("h-14 px-3 py-2 first:pl-6 last:pr-6 lg:first:pl-8 lg:last:pr-8", column.align === "right" && "text-right tnum", column.className)}>
                  {index === 0 && onOpen ? (
                    <button type="button" onClick={(event) => { event.stopPropagation(); onOpen(row); }} className="block max-w-full rounded-control text-left">
                      <span className="sr-only">Buka </span>
                      {column.cell(row)}
                    </button>
                  ) : (
                    column.cell(row)
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>

      <ul className="divide-y border-t md:hidden" aria-label={label}>
        {visible.map((row) => (
          <li key={rowKey(row)}>
            {onOpen ? (
              <button type="button" onClick={() => onOpen(row)} className="block w-full px-4 py-3.5 text-left active:bg-canvas sm:px-6">{mobile(row)}</button>
            ) : (
              <div className="px-4 py-3.5 sm:px-6">{mobile(row)}</div>
            )}
          </li>
        ))}
      </ul>

      {pages > 1 && (
        <nav aria-label={`Halaman ${label}`} className="flex items-center justify-between gap-4 border-t px-4 py-2.5 text-sm text-muted sm:px-6 md:border-t-0 lg:px-8">
          <p className="tnum">
            {number(current * pageSize + 1)}–{number(Math.min((current + 1) * pageSize, rows.length))} dari {number(rows.length)}
          </p>
          <div className="flex items-center gap-1">
            <IconButton label="Halaman sebelumnya" disabled={current === 0} onClick={() => setPage(current - 1)}><ChevronLeft /></IconButton>
            <span className="px-1 tnum">{current + 1} / {pages}</span>
            <IconButton label="Halaman berikutnya" disabled={current === pages - 1} onClick={() => setPage(current + 1)}><ChevronRight /></IconButton>
          </div>
        </nav>
      )}
    </div>
  );
}

/** Tab penyaring dengan jumlah, bisa digulir di ponsel. */
export function FilterTabs<T extends string>({ label, value, onChange, options }: { label: string; value: T; onChange: (value: T) => void; options: { value: T; label: string; count?: number }[] }) {
  return (
    <div role="group" aria-label={label} className="flex gap-5 overflow-x-auto px-4 no-scrollbar sm:px-6 lg:px-8">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className={cn("flex h-11 shrink-0 items-center gap-1.5 border-b-2 text-sm -outline-offset-2", value === option.value ? "border-navy font-medium text-ink" : "border-transparent text-muted hover:text-ink")}
        >
          {option.label}
          {option.count !== undefined && <span className="tnum text-muted">{option.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function Toolbar({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap items-center gap-2 px-4 py-3 sm:px-6 lg:px-8">{children}</div>;
}
