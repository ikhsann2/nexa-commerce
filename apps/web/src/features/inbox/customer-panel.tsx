"use client";

import { Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button, ButtonLink } from "@/components/ui/button";
import { Badge, Facts, OrderBadge } from "@/components/ui/display";
import { OrderTrail } from "@/components/ui/order-trail";
import { customerStats, SEGMENT_LABEL } from "@/domain/metrics";
import { orderTotal } from "@/domain/orders";
import type { Conversation, Customer } from "@/domain/types";
import { useCan, useResource } from "@/hooks/use-data";
import { dateShort, rupiah } from "@/lib/format";
import { OrderForm } from "../orders/order-form";

export function CustomerPanel({ customer, conversation }: { customer: Customer; conversation: Conversation }) {
  const allOrders = useResource("orders").data ?? [];
  const allowed = useCan();
  const [creating, setCreating] = useState(false);
  const orders = allOrders.filter((order) => order.customerId === customer.id);
  const active = orders.find((order) => order.id === conversation.orderId);
  const stats = customerStats(customer, allOrders);
  return (
    <div className="divide-y">
      <section className="p-5">
        <div className="flex items-start justify-between gap-3">
          <h2 className="font-semibold">{customer.name}</h2>
          <Badge icon={false}>{SEGMENT_LABEL[stats.segment]}</Badge>
        </div>
        <Facts className="mt-4 grid-cols-[6.5rem_1fr]" items={[
          ["Telepon", customer.phone],
          ["Kota", customer.city],
          ["Belanja", rupiah(stats.spent)],
          ["Pesanan", `${stats.orders} lunas`],
          ["Promosi", customer.consent ? "Diizinkan" : "Tidak diizinkan"],
        ]} />
        <ButtonLink href={`/customers?id=${customer.id}`} className="mt-5 w-full">Buka profil</ButtonLink>
      </section>

      {active && (
        <section className="p-5">
          <h3 className="text-sm font-semibold">Pesanan di percakapan ini</h3>
          <Link href={`/orders?id=${active.id}`} className="mt-3 block rounded-control border p-3.5 hover:border-control">
            <span className="flex items-center justify-between gap-2 text-sm"><span className="font-medium tnum">{active.number}</span><OrderBadge status={active.status} /></span>
            <OrderTrail status={active.status} className="mt-3 w-full" />
            <span className="mt-3 block space-y-1 text-sm text-body">
              {active.items.map((item) => <span key={item.variantId} className="block">{item.qty} x {item.productName} {item.variantLabel}</span>)}
            </span>
            <span className="mt-2 block text-sm font-semibold tnum">{rupiah(orderTotal(active))}</span>
          </Link>
        </section>
      )}

      <section className="p-5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold">Riwayat pesanan</h3>
          {allowed("orders", "manage") && <Button size="sm" onClick={() => setCreating(true)}><Plus />Buat</Button>}
        </div>
        {orders.length ? (
          <ul className="mt-2 divide-y">
            {orders.slice(0, 5).map((order) => (
              <li key={order.id}>
                <Link href={`/orders?id=${order.id}`} className="flex items-center justify-between gap-3 py-2.5 text-sm hover:text-brand-strong">
                  <span><span className="block font-medium tnum">{order.number}</span><span className="text-xs text-muted">{dateShort(order.createdAt)}</span></span>
                  <span className="tnum">{rupiah(orderTotal(order))}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : <p className="mt-2 text-sm text-muted">Belum pernah memesan.</p>}
      </section>

      {customer.notes.length > 0 && (
        <section className="p-5">
          <h3 className="text-sm font-semibold">Catatan</h3>
          {customer.notes.map((note) => <p key={note.id} className="mt-2 text-sm text-body">{note.text}<span className="mt-0.5 block text-xs text-muted">{note.by}, {dateShort(note.at)}</span></p>)}
        </section>
      )}
      <OrderForm open={creating} onOpenChange={setCreating} customerId={customer.id} channel={conversation.channel} conversationId={conversation.id} />
    </div>
  );
}
