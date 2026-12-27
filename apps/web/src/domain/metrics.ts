import { isRevenue, orderTotal } from "./orders";
import type { Channel, Conversation, Customer, Order } from "./types";

export interface Range {
  from: Date;
  to: Date;
}

export const DAY = 86_400_000;

export function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days, date.getHours(), date.getMinutes());
}

/** N hari terakhir termasuk hari ini, dari awal hari sampai akhir hari ini. */
export function lastDays(days: number, now = new Date()): Range {
  const today = startOfDay(now);
  return { from: addDays(today, 1 - days), to: new Date(addDays(today, 1).getTime() - 1) };
}

export function previousRange(range: Range): Range {
  const days = daysIn(range);
  return { from: addDays(range.from, -days), to: new Date(range.from.getTime() - 1) };
}

export function daysIn(range: Range): number {
  return Math.round((startOfDay(range.to).getTime() - startOfDay(range.from).getTime()) / DAY) + 1;
}

export function within(iso: string | undefined, range: Range): boolean {
  if (!iso) return false;
  const time = new Date(iso).getTime();
  return time >= range.from.getTime() && time <= range.to.getTime();
}

/** Pendapatan dihitung pada tanggal lunas, tanpa pesanan yang dananya dikembalikan. */
export function revenueOrders(orders: Order[], range: Range): Order[] {
  return orders.filter((order) => isRevenue(order) && within(order.paidAt, range));
}

export function sumTotals(orders: Order[]): number {
  return orders.reduce((sum, order) => sum + orderTotal(order), 0);
}

export function dailyRevenue(orders: Order[], range: Range): { date: string; value: number; count: number }[] {
  const buckets = new Map<string, { value: number; count: number }>();
  for (let index = 0; index < daysIn(range); index += 1) {
    buckets.set(startOfDay(addDays(range.from, index)).toDateString(), { value: 0, count: 0 });
  }
  for (const order of revenueOrders(orders, range)) {
    const bucket = buckets.get(new Date(order.paidAt!).toDateString());
    if (bucket) {
      bucket.value += orderTotal(order);
      bucket.count += 1;
    }
  }
  return [...buckets].map(([key, bucket]) => ({ date: new Date(key).toISOString(), ...bucket }));
}

export function percentChange(current: number, previous: number): number | null {
  if (previous === 0) return null;
  return Math.round(((current - previous) / previous) * 100);
}

export interface ProductSales {
  name: string;
  qty: number;
  revenue: number;
}

export function productSales(orders: Order[]): ProductSales[] {
  const totals = new Map<string, ProductSales>();
  for (const item of orders.flatMap((order) => order.items)) {
    const row = totals.get(item.productName) ?? { name: item.productName, qty: 0, revenue: 0 };
    row.qty += item.qty;
    row.revenue += item.qty * item.price;
    totals.set(item.productName, row);
  }
  return [...totals.values()].sort((a, b) => b.revenue - a.revenue);
}

export function channelRevenue(orders: Order[]): Record<Channel, number> {
  const totals: Record<Channel, number> = { whatsapp: 0, instagram: 0, website: 0 };
  for (const order of orders) totals[order.channel] += orderTotal(order);
  return totals;
}

/** Konversi = pesanan dibayar / pesanan dibuat, pada pesanan yang dibuat dalam rentang. */
export function conversion(orders: Order[], range: Range): { created: number; confirmed: number; paid: number; done: number } {
  const created = orders.filter((order) => within(order.createdAt, range));
  return {
    created: created.length,
    confirmed: created.filter((order) => order.status !== "pending" && order.history.some((event) => event.to === "awaiting_payment")).length,
    paid: created.filter((order) => order.paidAt).length,
    done: created.filter((order) => order.status === "completed").length,
  };
}

export type Segment = "setia" | "aktif" | "baru" | "mulai_pergi" | "tidak_aktif" | "calon";

export const SEGMENT_LABEL: Record<Segment, string> = {
  setia: "Setia",
  aktif: "Aktif",
  baru: "Baru",
  mulai_pergi: "Mulai menjauh",
  tidak_aktif: "Tidak aktif",
  calon: "Belum membeli",
};

export interface CustomerStats {
  orders: number;
  spent: number;
  lastOrder?: string;
  segment: Segment;
}

/** Segmentasi RFM sederhana: jarak pembelian terakhir, frekuensi, dan nilai. */
export function customerStats(customer: Pick<Customer, "id">, orders: Order[], now = new Date()): CustomerStats {
  const paid = orders.filter((order) => order.customerId === customer.id && isRevenue(order));
  const lastOrder = paid.map((order) => order.paidAt ?? order.createdAt).sort().at(-1);
  const stats = { orders: paid.length, spent: sumTotals(paid), lastOrder };
  if (!lastOrder) return { ...stats, segment: "calon" };
  const recency = (now.getTime() - new Date(lastOrder).getTime()) / DAY;
  if (recency > 45) return { ...stats, segment: "tidak_aktif" };
  if (recency > 28) return { ...stats, segment: "mulai_pergi" };
  if (paid.length >= 6) return { ...stats, segment: "setia" };
  if (paid.length === 1) return { ...stats, segment: "baru" };
  return { ...stats, segment: "aktif" };
}

export function lastMessage(conversation: Conversation) {
  return conversation.messages.at(-1);
}
