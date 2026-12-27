"use client";

import { lastDays, startOfDay, type Range } from "@/domain/metrics";
import { Input, Select } from "@/components/ui/form";
import { useQueryState } from "@/hooks/use-query-state";
import { toDateInput } from "@/lib/format";

const PRESETS: Record<string, { label: string; days: number }> = {
  "1": { label: "Hari ini", days: 1 },
  "7": { label: "7 hari terakhir", days: 7 },
  "30": { label: "30 hari terakhir", days: 30 },
  "60": { label: "60 hari terakhir", days: 60 },
};

function parseDay(value: string | undefined): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value ?? "");
  return match ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])) : null;
}

/** Rentang disimpan di alamat halaman: "30" atau "2026-12-01_2026-12-10". */
export function useDateRange(fallback = "30"): { value: string; setValue: (value: string) => void; range: Range } {
  const [value, setValue] = useQueryState("rentang", fallback);
  const preset = PRESETS[value];
  if (preset) return { value, setValue, range: lastDays(preset.days) };
  const [from, to] = value.split("_").map(parseDay);
  if (from && to && from <= to) return { value, setValue, range: { from, to: new Date(startOfDay(to).getTime() + 86_400_000 - 1) } };
  return { value: fallback, setValue, range: lastDays(PRESETS[fallback]!.days) };
}

export function DateRange({ value, setValue, range }: ReturnType<typeof useDateRange>) {
  const custom = !PRESETS[value];
  const [from, to] = [toDateInput(range.from), toDateInput(range.to)];
  const today = toDateInput(new Date());
  return (
    <div className="flex flex-wrap items-center gap-2 max-sm:w-full">
      <Select aria-label="Rentang waktu" value={custom ? "custom" : value} onChange={(event) => setValue(event.target.value === "custom" ? `${from}_${to}` : event.target.value)} wrapperClassName="max-sm:w-full sm:w-44">
        {Object.entries(PRESETS).map(([key, preset]) => <option key={key} value={key}>{preset.label}</option>)}
        <option value="custom">Pilih tanggal</option>
      </Select>
      {custom && (
        <div className="flex items-center gap-2 max-sm:w-full">
          <Input type="date" aria-label="Dari tanggal" value={from} max={to} onChange={(event) => event.target.value && setValue(`${event.target.value}_${to}`)} className="min-w-0 sm:w-38" />
          <span className="text-sm text-muted">sampai</span>
          <Input type="date" aria-label="Sampai tanggal" value={to} min={from} max={today} onChange={(event) => event.target.value && setValue(`${from}_${event.target.value}`)} className="min-w-0 sm:w-38" />
        </div>
      )}
    </div>
  );
}
