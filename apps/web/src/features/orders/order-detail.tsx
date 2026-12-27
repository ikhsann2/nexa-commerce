"use client";

import { FileText, FlaskConical, MessagesSquare } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button, ButtonLink } from "@/components/ui/button";
import { ChannelTag, Facts, Notice, OrderBadge } from "@/components/ui/display";
import { Field, Textarea } from "@/components/ui/form";
import { Confirm, Dialog, Sheet } from "@/components/ui/overlay";
import { OrderTrail } from "@/components/ui/order-trail";
import { canTransition, orderTotal, subtotal } from "@/domain/orders";
import type { Customer, Order } from "@/domain/types";
import { useCan, useCommand, useResource } from "@/hooks/use-data";
import { dateTime, rupiah } from "@/lib/format";
import { ShipDialog } from "../shipping/ship-dialog";

export function OrderDetail({ order, customer, onClose }: { order: Order; customer?: Customer; onClose: () => void }) {
  const allowed = useCan();
  const conversations = useResource("conversations").data;
  const payment = useResource("payments").data?.find((entry) => entry.orderId === order.id);
  const approval = useResource("approvals").data?.find((entry) => entry.orderId === order.id && entry.kind === "refund" && entry.status === "waiting");
  const move = useCommand("order.transition", { success: (_, input) => ({ awaiting_payment: "Pesanan dikonfirmasi, stok ditahan", processing: "Pesanan mulai dikemas", completed: "Pesanan selesai", cancelled: "Pesanan dibatalkan" })[input.to as string] ?? "Status diperbarui" });
  const confirmTransfer = useCommand("payment.confirmTransfer", { success: "Transfer dikonfirmasi, pesanan lunas" });
  const simulate = useCommand("payment.simulate", { success: "Simulasi pembayaran diproses" });
  const [shipping, setShipping] = useState(false);
  const [refunding, setRefunding] = useState(false);
  const chat = conversations?.find((conversation) => conversation.orderId === order.id);
  const waitingGateway = order.status === "awaiting_payment" && order.paymentMethod === "gateway" && payment?.status === "pending";
  const waitingTransfer = order.status === "awaiting_payment" && order.paymentMethod === "transfer";
  const manageOrder = allowed("orders", "manage");
  const manageShipping = allowed("shipping", "manage");

  const primary =
    order.status === "pending" && manageOrder ? <Button variant="primary" loading={move.isPending} onClick={() => move.mutate({ id: order.id, to: "awaiting_payment" })}>Pelanggan sudah setuju</Button>
    : waitingTransfer && allowed("confirm_transfer", "manage") ? (
      <Confirm title={`Konfirmasi transfer ${order.number}?`} description={`Pastikan ${rupiah(orderTotal(order))} sudah terlihat di mutasi rekening toko. Foto bukti saja tidak cukup.`} action="Dana sudah masuk" onConfirm={() => confirmTransfer.mutate({ orderId: order.id })} trigger={<Button variant="primary" loading={confirmTransfer.isPending}>Konfirmasi transfer</Button>} />
    )
    : order.status === "paid" && manageShipping ? <Button variant="primary" loading={move.isPending} onClick={() => move.mutate({ id: order.id, to: "processing" })}>Mulai kemas</Button>
    : order.status === "processing" && manageShipping ? <Button variant="primary" onClick={() => setShipping(true)}>Masukkan resi</Button>
    : order.status === "shipped" && manageShipping ? <Button variant="primary" loading={move.isPending} onClick={() => move.mutate({ id: order.id, to: "completed" })}>Tandai diterima</Button>
    : null;
  const canCancel = canTransition(order.status, "cancelled") && manageOrder;
  const canRefund = canTransition(order.status, "refunded") && allowed("refund", "request") && !approval;

  return (
    <Sheet
      open
      onOpenChange={(open) => !open && onClose()}
      title={order.number}
      description={`${customer?.name ?? "Pelanggan"}, ${dateTime(order.createdAt)}`}
      footer={(primary || canCancel || canRefund) && (
        <>
          {canCancel && <Confirm danger title={`Batalkan ${order.number}?`} description="Stok yang ditahan akan dilepas. Pesanan yang batal tidak bisa dibuka lagi." action="Batalkan pesanan" onConfirm={() => move.mutate({ id: order.id, to: "cancelled" })} trigger={<Button variant="danger-outline">Batalkan</Button>} />}
          {canRefund && <Button onClick={() => setRefunding(true)}>Ajukan refund</Button>}
          {primary}
        </>
      )}
    >
      <div className="divide-y">
        <section className="px-5 py-6">
          {order.status === "cancelled" || order.status === "refunded" ? <OrderBadge status={order.status} /> : <OrderTrail status={order.status} size="lg" />}
        </section>

        {(approval || waitingTransfer || waitingGateway || payment?.status === "exception") && (
          <section className="space-y-3 px-5 py-4">
            {approval && <Notice tone="warning" title="Refund menunggu persetujuan">Diajukan {approval.requestedBy.name}. {approval.reason}</Notice>}
            {payment?.status === "exception" && <Notice tone="danger" title="Pembayaran perlu dicek" action={<ButtonLink size="sm" href="/payments?status=exception">Tangani</ButtonLink>}>{payment.issue?.note}</Notice>}
            {waitingTransfer && <Notice tone="warning" title={order.proofAttached ? "Pelanggan sudah mengirim bukti transfer" : "Menunggu transfer pelanggan"}>Status berubah setelah mutasi rekening dicek.</Notice>}
            {waitingGateway && (
              <Notice tone="neutral" title="Menunggu pemberitahuan payment gateway">
                <p>Berlaku sampai {order.expiresAt && dateTime(order.expiresAt)}.</p>
                {allowed("payments", "manage") && (
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <span className="flex items-center gap-1.5 text-xs text-warning-ink"><FlaskConical className="size-3.5" aria-hidden />Simulasi</span>
                    <Button size="sm" onClick={() => simulate.mutate({ orderId: order.id, outcome: "paid" })}>Lunas</Button>
                    <Button size="sm" onClick={() => simulate.mutate({ orderId: order.id, outcome: "expired" })}>Kedaluwarsa</Button>
                    <Button size="sm" onClick={() => simulate.mutate({ orderId: order.id, outcome: "mismatch" })}>Jumlah kurang</Button>
                  </div>
                )}
              </Notice>
            )}
          </section>
        )}

        <section className="px-5 py-5">
          <h3 className="text-sm font-semibold">Isi pesanan</h3>
          <ul className="mt-3 space-y-3 text-sm">
            {order.items.map((item) => (
              <li key={item.variantId} className="flex justify-between gap-4">
                <span><span className="block font-medium">{item.productName}</span><span className="text-muted">{item.variantLabel}, {item.sku}</span></span>
                <span className="text-right tnum"><span className="block">{rupiah(item.qty * item.price)}</span><span className="text-muted">{item.qty} x {rupiah(item.price)}</span></span>
              </li>
            ))}
          </ul>
          <dl className="mt-4 space-y-1.5 border-t pt-4 text-sm tnum">
            <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd>{rupiah(subtotal(order.items))}</dd></div>
            {order.discount > 0 && <div className="flex justify-between"><dt className="text-muted">Diskon</dt><dd>{rupiah(-order.discount)}</dd></div>}
            <div className="flex justify-between"><dt className="text-muted">Ongkir</dt><dd>{rupiah(order.shippingCost)}</dd></div>
            <div className="flex justify-between pt-1.5 text-base font-semibold"><dt>Total</dt><dd>{rupiah(orderTotal(order))}</dd></div>
          </dl>
        </section>

        <section className="px-5 py-5">
          <h3 className="text-sm font-semibold">Pelanggan dan pengiriman</h3>
          <Facts className="mt-3" items={[
            ["Nama", customer && allowed("customers") ? <Link key="c" href={`/customers?id=${customer.id}`} className="text-brand-strong underline-offset-4 hover:underline">{customer.name}</Link> : customer?.name],
            ["Alamat", `${order.address}, ${order.city}`],
            ["Kurir", order.courier ?? "Belum dikirim"],
            ["Nomor resi", order.tracking ?? "Belum ada"],
            ["Cara bayar", order.paymentMethod === "gateway" ? "Tautan pembayaran" : "Transfer manual"],
            ["Kanal", <ChannelTag key="k" channel={order.channel} />],
            ["Dibuat oleh", order.createdBy.name],
          ]} />
          <div className="mt-5 flex flex-wrap gap-2">
            {order.status !== "pending" && <ButtonLink href={`/invoice?id=${order.id}`}><FileText />Lihat invoice</ButtonLink>}
            {chat && allowed("inbox") && <ButtonLink href={`/inbox?id=${chat.id}`}><MessagesSquare />Buka percakapan</ButtonLink>}
          </div>
        </section>

        <section className="px-5 py-5">
          <h3 className="text-sm font-semibold">Riwayat</h3>
          <ol className="mt-4">
            {[...order.history].reverse().map((event, index, list) => (
              <li key={event.id} className="relative flex gap-3 pb-5 text-sm last:pb-0">
                {index < list.length - 1 && <span aria-hidden className="absolute top-3 bottom-[-0.375rem] left-[0.21875rem] w-px bg-line-strong" />}
                <span aria-hidden className={`relative mt-1.5 size-2 shrink-0 rounded-full ${index === 0 ? "bg-brand" : "bg-control"}`} />
                <span><span className="block">{event.text}</span><span className="text-xs text-muted">{event.actor.name}, {dateTime(event.at)}</span></span>
              </li>
            ))}
          </ol>
        </section>
      </div>
      <ShipDialog order={shipping ? order : null} onClose={() => setShipping(false)} />
      {refunding && <RefundDialog order={order} onClose={() => setRefunding(false)} />}
    </Sheet>
  );
}

function RefundDialog({ order, onClose }: { order: Order; onClose: () => void }) {
  const [reason, setReason] = useState("");
  const request = useCommand("refund.request", { success: "Refund diajukan dan menunggu persetujuan", onSuccess: onClose });
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()} title={`Ajukan refund ${order.number}`} description={`${rupiah(orderTotal(order))} akan dikembalikan setelah disetujui Pemilik atau Supervisor`}
      footer={<><Button onClick={onClose}>Batal</Button><Button variant="primary" disabled={reason.trim().length < 10} loading={request.isPending} onClick={() => request.mutate({ orderId: order.id, reason: reason.trim() })}>Ajukan refund</Button></>}>
      <Field label="Alasan" hint="Minimal 10 huruf. Tuliskan apa yang terjadi agar mudah diputuskan."><Textarea value={reason} onChange={(event) => setReason(event.target.value)} rows={4} /></Field>
    </Dialog>
  );
}
