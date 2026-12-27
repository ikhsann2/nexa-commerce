import {
  Bot, Boxes, ChartNoAxesColumn, CreditCard, FileText, House, MessagesSquare, Plug, ReceiptText, Settings, Shirt, Truck, UserCog, Users, WalletCards, Workflow,
  type LucideIcon,
} from "lucide-react";
import type { Area } from "@/domain/permissions";
import type { AttentionItem } from "@/domain/attention";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  area: Area;
  badge?: AttentionItem["kind"][];
}

export const NAV: { title: string; items: NavItem[] }[] = [
  {
    title: "Harian",
    items: [
      { href: "/dashboard", label: "Ringkasan", icon: House, area: "dashboard" },
      { href: "/inbox", label: "Inbox", icon: MessagesSquare, area: "inbox", badge: ["handoff", "suggestion"] },
      { href: "/orders", label: "Pesanan", icon: ReceiptText, area: "orders" },
      { href: "/payments", label: "Pembayaran", icon: WalletCards, area: "payments", badge: ["payment", "transfer"] },
      { href: "/shipping", label: "Pengiriman", icon: Truck, area: "shipping" },
    ],
  },
  {
    title: "Toko",
    items: [
      { href: "/products", label: "Produk", icon: Shirt, area: "products" },
      { href: "/inventory", label: "Stok", icon: Boxes, area: "inventory" },
      { href: "/customers", label: "Pelanggan", icon: Users, area: "customers" },
    ],
  },
  {
    title: "Otomatisasi",
    items: [
      { href: "/agents", label: "AI Agent", icon: Bot, area: "approvals", badge: ["approval"] },
      { href: "/workflows", label: "Alur kerja", icon: Workflow, area: "approvals" },
    ],
  },
  {
    title: "Analisis",
    items: [
      { href: "/analytics", label: "Analitik", icon: ChartNoAxesColumn, area: "dashboard" },
      { href: "/reports", label: "Laporan", icon: FileText, area: "dashboard" },
    ],
  },
  {
    title: "Pengelolaan",
    items: [
      { href: "/team", label: "Tim", icon: UserCog, area: "admin" },
      { href: "/integrations", label: "Integrasi", icon: Plug, area: "admin" },
      { href: "/subscription", label: "Langganan", icon: CreditCard, area: "admin" },
      { href: "/settings", label: "Pengaturan", icon: Settings, area: "audit" },
    ],
  },
];

export const NAV_ITEMS = NAV.flatMap((group) => group.items);

/** Urutan prioritas bilah bawah ponsel; empat pertama yang diizinkan peran akan tampil. */
export const MOBILE_PRIORITY = ["/dashboard", "/inbox", "/orders", "/inventory", "/shipping", "/customers", "/products"];
