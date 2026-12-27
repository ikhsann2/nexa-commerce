import type { Role } from "./types";

/** Matriks hak akses (PRD D.7). */
export type Area =
  | "dashboard"
  | "inbox"
  | "products"
  | "inventory"
  | "orders"
  | "confirm_transfer"
  | "payments"
  | "refund"
  | "shipping"
  | "customers"
  | "agents"
  | "approvals"
  | "admin"
  | "audit";

export type Access = "manage" | "request" | "read" | "none";

const RANK: Record<Access, number> = { none: 0, read: 1, request: 2, manage: 3 };

export const ROLE_LABEL: Record<Role, string> = {
  owner: "Pemilik",
  supervisor: "Supervisor",
  sales: "Admin penjualan",
  cs: "Customer service",
  warehouse: "Gudang",
};

export const ROLES = Object.keys(ROLE_LABEL) as Role[];

export const AREA_LABEL: Record<Area, string> = {
  dashboard: "Dashboard pendapatan",
  inbox: "Inbox",
  products: "Produk dan harga",
  inventory: "Stok",
  orders: "Pesanan",
  confirm_transfer: "Konfirmasi transfer manual",
  payments: "Pembayaran",
  refund: "Pengembalian dana",
  shipping: "Pengiriman",
  customers: "Pelanggan",
  agents: "Konfigurasi AI",
  approvals: "Persetujuan",
  admin: "Tim, integrasi, langganan",
  audit: "Catatan audit",
};

export const MATRIX: Record<Area, Record<Role, Access>> = {
  dashboard: { owner: "read", supervisor: "read", sales: "none", cs: "none", warehouse: "none" },
  inbox: { owner: "manage", supervisor: "manage", sales: "manage", cs: "manage", warehouse: "none" },
  products: { owner: "manage", supervisor: "manage", sales: "read", cs: "read", warehouse: "read" },
  inventory: { owner: "manage", supervisor: "manage", sales: "read", cs: "read", warehouse: "manage" },
  orders: { owner: "manage", supervisor: "manage", sales: "manage", cs: "read", warehouse: "read" },
  confirm_transfer: { owner: "manage", supervisor: "manage", sales: "none", cs: "none", warehouse: "none" },
  payments: { owner: "manage", supervisor: "manage", sales: "read", cs: "none", warehouse: "none" },
  refund: { owner: "manage", supervisor: "manage", sales: "request", cs: "request", warehouse: "none" },
  shipping: { owner: "manage", supervisor: "manage", sales: "read", cs: "read", warehouse: "manage" },
  customers: { owner: "manage", supervisor: "manage", sales: "manage", cs: "manage", warehouse: "none" },
  agents: { owner: "manage", supervisor: "read", sales: "none", cs: "none", warehouse: "none" },
  approvals: { owner: "manage", supervisor: "manage", sales: "none", cs: "none", warehouse: "none" },
  admin: { owner: "manage", supervisor: "none", sales: "none", cs: "none", warehouse: "none" },
  audit: { owner: "read", supervisor: "read", sales: "none", cs: "none", warehouse: "none" },
};

export function can(role: Role, area: Area, needed: Access = "read"): boolean {
  return RANK[MATRIX[area][role]] >= RANK[needed];
}
