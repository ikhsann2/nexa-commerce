import { available, stockLevel, variantLabel } from "@/domain/catalog";
import { customerStats, dailyRevenue, productSales, revenueOrders, SEGMENT_LABEL, sumTotals, within, type Range } from "@/domain/metrics";
import { orderTotal, STATUS_LABEL } from "@/domain/orders";
import type { AgentRun, Customer, Order, Product } from "@/domain/types";
import { dateLong, dateTime } from "@/lib/format";

export type ReportId = "penjualan" | "pesanan" | "produk" | "pelanggan" | "stok" | "ai";

export const REPORTS: Record<ReportId, { title: string; description: string; dated: boolean }> = {
  penjualan: { title: "Penjualan harian", description: "Jumlah pesanan lunas dan pendapatan per hari", dated: true },
  pesanan: { title: "Daftar pesanan", description: "Setiap pesanan yang dibuat beserta statusnya", dated: true },
  produk: { title: "Produk terjual", description: "Jumlah dan nilai penjualan per produk", dated: true },
  pelanggan: { title: "Pelanggan", description: "Total belanja dan kelompok pelanggan", dated: false },
  stok: { title: "Stok kritis", description: "Varian yang habis atau di bawah minimum", dated: false },
  ai: { title: "Aktivitas AI", description: "Tugas AI dan hasilnya", dated: true },
};

export interface Report {
  head: string[];
  rows: (string | number)[][];
  /** Kolom uang, untuk format tampilan. CSV tetap berisi angka murni. */
  money: number[];
  summary: string;
}

interface Source { orders: Order[]; products: Product[]; customers: Customer[]; runs: AgentRun[] }

export function buildReport(id: ReportId, { orders, products, customers, runs }: Source, range: Range): Report {
  const paid = revenueOrders(orders, range);
  const nameOf = (customerId: string) => customers.find((customer) => customer.id === customerId)?.name ?? "Pelanggan";
  switch (id) {
    case "penjualan": {
      const rows = dailyRevenue(orders, range).map((day) => [dateLong(day.date), day.count, day.value]);
      return { head: ["Tanggal", "Pesanan lunas", "Pendapatan"], rows, money: [2], summary: `${paid.length} pesanan lunas` };
    }
    case "pesanan": {
      const list = orders.filter((order) => within(order.createdAt, range));
      return { head: ["Nomor", "Waktu", "Pelanggan", "Status", "Total"], rows: list.map((order) => [order.number, dateTime(order.createdAt), nameOf(order.customerId), STATUS_LABEL[order.status], orderTotal(order)]), money: [4], summary: `${list.length} pesanan dibuat` };
    }
    case "produk": {
      const rows = productSales(paid).map((row) => [row.name, row.qty, row.revenue]);
      return { head: ["Produk", "Terjual", "Nilai"], rows, money: [2], summary: `${rows.length} produk terjual, belum termasuk ongkir` };
    }
    case "pelanggan": {
      const rows = customers.map((customer) => ({ customer, stats: customerStats(customer, orders) })).sort((a, b) => b.stats.spent - a.stats.spent).map(({ customer, stats }) => [customer.name, customer.city, SEGMENT_LABEL[stats.segment], stats.orders, stats.spent]);
      return { head: ["Nama", "Kota", "Kelompok", "Pesanan", "Total belanja"], rows, money: [4], summary: `${rows.length} pelanggan, seluruh waktu` };
    }
    case "stok": {
      const rows = products.filter((product) => product.status === "active").flatMap((product) => product.variants.filter((variant) => stockLevel(variant) !== "ok").map((variant) => [product.name, variantLabel(variant), variant.sku, available(variant), variant.min]));
      return { head: ["Produk", "Varian", "SKU", "Tersedia", "Minimum"], rows, money: [], summary: `${rows.length} varian perlu diisi, keadaan saat ini` };
    }
    case "ai": {
      const outcome = { success: "Berhasil", handoff: "Ke petugas", blocked: "Ditolak aturan", error: "Gagal" };
      const list = runs.filter((run) => within(run.at, range));
      return { head: ["Waktu", "Tugas", "Pemicu", "Hasil"], rows: list.map((run) => [dateTime(run.at), run.summary, run.trigger, outcome[run.outcome]]), money: [], summary: `${list.length} tugas` };
    }
  }
}

export const reportTotal = (orders: Order[], range: Range) => sumTotals(revenueOrders(orders, range));
