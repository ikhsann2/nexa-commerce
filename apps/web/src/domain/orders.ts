import type { Order, OrderItem, OrderStatus } from "./types";

/** Mesin status pesanan (PRD, Modul 5). Transisi yang tidak tercantum selalu ditolak. */
export const TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  pending: ["awaiting_payment", "cancelled"],
  awaiting_payment: ["paid", "cancelled"],
  paid: ["processing", "refunded"],
  processing: ["shipped", "refunded"],
  shipped: ["completed", "refunded"],
  completed: ["refunded"],
  cancelled: [],
  refunded: [],
};

export const ORDER_STATUSES = Object.keys(TRANSITIONS) as OrderStatus[];

export const STATUS_LABEL: Record<OrderStatus, string> = {
  pending: "Menunggu persetujuan",
  awaiting_payment: "Menunggu bayar",
  paid: "Lunas",
  processing: "Dikemas",
  shipped: "Dikirim",
  completed: "Selesai",
  cancelled: "Dibatalkan",
  refunded: "Dana dikembalikan",
};

export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

/** Pesanan yang uangnya sudah diterima dan belum dikembalikan. */
export function isRevenue(order: Pick<Order, "status">): boolean {
  return ["paid", "processing", "shipped", "completed"].includes(order.status);
}

/** Stok ditahan sejak pelanggan setuju sampai barang keluar gudang. */
export function holdsStock(status: OrderStatus): boolean {
  return status === "awaiting_payment" || status === "paid" || status === "processing";
}

export function subtotal(items: Pick<OrderItem, "qty" | "price">[]): number {
  return items.reduce((sum, item) => sum + item.qty * item.price, 0);
}

export function orderTotal(order: Pick<Order, "items" | "discount" | "shippingCost">): number {
  return subtotal(order.items) - order.discount + order.shippingCost;
}

/** Lima perhentian jejak pesanan, elemen visual khas NEXA. */
export const TRAIL = ["Chat", "Stok", "Bayar", "Kirim", "Selesai"] as const;

/** Jumlah perhentian yang sudah dilewati. */
export function trailProgress(status: OrderStatus): number {
  const passed: Record<OrderStatus, number> = {
    pending: 1,
    awaiting_payment: 2,
    paid: 3,
    processing: 3,
    shipped: 4,
    completed: 5,
    cancelled: 0,
    refunded: 0,
  };
  return passed[status];
}

/** Ringkasan satu baris; varian dari produk yang sama digabung. */
export function itemSummary(items: Pick<OrderItem, "productName" | "qty">[]): string {
  const totals = new Map<string, number>();
  for (const item of items) totals.set(item.productName, (totals.get(item.productName) ?? 0) + item.qty);
  return [...totals].map(([name, qty]) => `${qty} x ${name}`).join(", ");
}
