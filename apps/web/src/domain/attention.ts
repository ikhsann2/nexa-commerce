import { stockLevel, variantLabel } from "./catalog";
import { can } from "./permissions";
import type { Approval, Conversation, Customer, Order, Payment, Product, Role } from "./types";

export interface AttentionItem {
  id: string;
  kind: "handoff" | "approval" | "payment" | "transfer" | "stock" | "suggestion";
  title: string;
  detail: string;
  href: string;
  at?: string;
}

interface Source {
  conversations: Conversation[];
  customers: Customer[];
  approvals: Approval[];
  payments: Payment[];
  orders: Order[];
  products: Product[];
}

/** Daftar "perlu tindakan": hanya hal yang benar-benar menunggu manusia, sesuai peran. */
export function buildAttention(source: Source, role: Role): AttentionItem[] {
  const items: AttentionItem[] = [];
  const customer = (id: string) => source.customers.find((entry) => entry.id === id)?.name ?? "Pelanggan";
  const order = (id: string) => source.orders.find((entry) => entry.id === id);

  if (can(role, "inbox", "manage")) {
    for (const conversation of source.conversations) {
      const at = conversation.messages.at(-1)?.at;
      const href = `/inbox?id=${conversation.id}`;
      if (conversation.state === "needs_human") items.push({ id: `h-${conversation.id}`, kind: "handoff", title: `${customer(conversation.customerId)} menunggu petugas`, detail: conversation.handoffReason ?? "Diserahkan oleh AI", href, at });
      else if (conversation.suggestion) items.push({ id: `g-${conversation.id}`, kind: "suggestion", title: `Saran balasan untuk ${customer(conversation.customerId)}`, detail: "Periksa lalu kirim", href, at });
    }
  }
  if (can(role, "approvals", "manage")) {
    for (const approval of source.approvals.filter((entry) => entry.status === "waiting")) {
      items.push({ id: `a-${approval.id}`, kind: "approval", title: approval.title, detail: `Diajukan ${approval.requestedBy.name}`, href: "/agents?tab=persetujuan", at: approval.requestedAt });
    }
  }
  if (can(role, "payments", "manage")) {
    for (const payment of source.payments) {
      const related = order(payment.orderId);
      if (!related) continue;
      if (payment.status === "exception") items.push({ id: `p-${payment.id}`, kind: "payment", title: `Pembayaran ${related.number} perlu dicek`, detail: payment.issue?.kind === "late" ? "Dana masuk setelah pesanan batal" : "Jumlah tidak sesuai", href: "/payments?status=exception", at: payment.createdAt });
      else if (payment.method === "transfer" && payment.status === "pending" && related.proofAttached) items.push({ id: `t-${payment.id}`, kind: "transfer", title: `Cek mutasi untuk ${related.number}`, detail: `${customer(related.customerId)} mengirim bukti transfer`, href: `/orders?id=${related.id}`, at: payment.createdAt });
    }
  }
  if (can(role, "inventory", "manage")) {
    const low = source.products.filter((product) => product.status === "active").flatMap((product) => product.variants.map((variant) => ({ product, variant, level: stockLevel(variant) }))).filter((row) => row.level !== "ok");
    if (low.length) {
      const first = low.find((row) => row.level === "out") ?? low[0]!;
      items.push({ id: "stock", kind: "stock", title: `${low.length} varian perlu diisi ulang`, detail: `Termasuk ${first.product.name} ${variantLabel(first.variant)}`, href: "/inventory?level=perlu" });
    }
  }
  return items.sort((a, b) => (b.at ?? "").localeCompare(a.at ?? ""));
}
