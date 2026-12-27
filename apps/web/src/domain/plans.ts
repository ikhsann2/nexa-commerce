import type { PlanId } from "./types";

export interface Plan {
  id: PlanId;
  name: string;
  price: number;
  audience: string;
  conversations: number;
  members: number;
  products: number;
  extras: string[];
}

/** HIPOTESIS: harga dan batas belum divalidasi dengan toko pilot. Ubah di sini saja. */
export const PLANS: Plan[] = [
  { id: "rintis", name: "Rintis", price: 149000, audience: "Toko yang baru mulai berjualan lewat chat", conversations: 300, members: 2, products: 100, extras: ["Mode Saran", "Verifikasi pembayaran", "Stok dan pesanan"] },
  { id: "tumbuh", name: "Tumbuh", price: 399000, audience: "Toko dengan admin dan gudang sendiri", conversations: 1500, members: 6, products: 1000, extras: ["Semua di Rintis", "Mode Otomatis", "Peran dan persetujuan", "Kelompok pelanggan"] },
  { id: "skala", name: "Skala", price: 899000, audience: "Brand dan distributor dengan beberapa tim", conversations: 5000, members: 20, products: 10000, extras: ["Semua di Tumbuh", "Alur kerja sendiri", "Laporan lengkap", "Pendampingan awal"] },
];
