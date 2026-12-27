const money = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 });

export function rupiah(value: number): string {
  return `${value < 0 ? "-" : ""}Rp${money.format(Math.abs(value))}`;
}

export function rupiahShort(value: number): string {
  if (value >= 1_000_000) return `Rp${(value / 1_000_000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} jt`;
  if (value >= 1_000) return `Rp${money.format(value / 1_000)} rb`;
  return rupiah(value);
}

export function number(value: number): string {
  return money.format(value);
}

const withOptions = (options: Intl.DateTimeFormatOptions) => {
  const formatter = new Intl.DateTimeFormat("id-ID", options);
  return (value: string | Date) => formatter.format(new Date(value));
};

export const dateShort = withOptions({ day: "numeric", month: "short" });
export const dateLong = withOptions({ day: "numeric", month: "long", year: "numeric" });
export const time = withOptions({ hour: "2-digit", minute: "2-digit" });
export const dateTime = (value: string | Date) => `${dateShort(value)}, ${time(value)}`;

/** Waktu relatif singkat untuk daftar yang sering dipindai. */
export function ago(value: string, now = Date.now()): string {
  const minutes = Math.round((now - new Date(value).getTime()) / 60_000);
  if (minutes < 1) return "Baru saja";
  if (minutes < 60) return `${minutes} mnt lalu`;
  if (minutes < 60 * 24) return `${Math.round(minutes / 60)} jam lalu`;
  if (minutes < 60 * 24 * 7) return `${Math.round(minutes / 1440)} hari lalu`;
  return dateShort(value);
}

/** Nilai <input type="date"> dalam waktu lokal. */
export function toDateInput(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
