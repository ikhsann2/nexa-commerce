"use client";

import { Banknote } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { DataTable, FilterTabs, Toolbar, type Column } from "@/components/ui/data-table";
import { Badge, Facts, PageHeader, type Tone } from "@/components/ui/display";
import { Field, SearchInput, Textarea } from "@/components/ui/form";
import { Dialog } from "@/components/ui/overlay";
import { Async, EmptyState } from "@/components/ui/states";
import type { Customer, Order, Payment, PaymentStatus } from "@/domain/types";
import { useCan, useCommand, useResource } from "@/hooks/use-data";
import { useQueryState } from "@/hooks/use-query-state";
import { useRouter } from "next/navigation";
import { dateTime, rupiah } from "@/lib/format";

const STATUS: Record<PaymentStatus, { label: string; tone: Tone }> = {
  pending: { label: "Menunggu", tone: "warning" },
  paid: { label: "Lunas", tone: "success" },
  exception: { label: "Perlu dicek", tone: "danger" },
  expired: { label: "Kedaluwarsa", tone: "neutral" },
  refunded: { label: "Dikembalikan", tone: "neutral" },
  cancelled: { label: "Dibatalkan", tone: "neutral" },
};

interface Row {
  payment: Payment;
  order: Order;
  customer: string;
}

export function PaymentsPage() {
  const payments = useResource("payments");
  const orders = useResource("orders");
  const customers = useResource("customers");
  return <Async queries={[payments, orders, customers]}>{(list, orderList, people) => <PaymentsView payments={list} orders={orderList} customers={people} />}</Async>;
}

function PaymentsView({ payments, orders, customers }: { payments: Payment[]; orders: Order[]; customers: Customer[] }) {
  const router = useRouter();
  const allowed = useCan();
  const [status, setStatus] = useQueryState("status", "semua");
  const [search, setSearch] = useState("");
  const [resolving, setResolving] = useState<Row | null>(null);
  const orderById = new Map(orders.map((order) => [order.id, order]));
  const names = new Map(customers.map((customer) => [customer.id, customer.name]));
  const rows = payments.flatMap((payment): Row[] => {
    const order = orderById.get(payment.orderId);
    return order ? [{ payment, order, customer: names.get(order.customerId) ?? "Pelanggan" }] : [];
  });
  const term = search.trim().toLowerCase();
  const matching = rows.filter((row) => !term || `${row.order.number} ${row.customer} ${row.payment.reference}`.toLowerCase().includes(term));
  const visible = status === "semua" ? matching : matching.filter((row) => row.payment.status === status);
  const exceptions = rows.filter((row) => row.payment.status === "exception");
  const open = (row: Row) => (row.payment.status === "exception" && allowed("payments", "manage") ? setResolving(row) : router.push(`/orders?id=${row.order.id}`));

  const columns: Column<Row>[] = [
    { key: "order", header: "Pesanan", sort: (row) => row.order.number, cell: (row) => <><span className="block font-medium tnum">{row.order.number}</span><span className="block text-xs text-muted">{row.customer}</span></> },
    { key: "method", header: "Cara bayar", cell: (row) => (row.payment.method === "gateway" ? "Tautan pembayaran" : "Transfer manual") },
    { key: "ref", header: "Referensi", className: "hidden lg:table-cell", cell: (row) => <span className="text-body tnum">{row.payment.reference}</span> },
    { key: "by", header: "Dikonfirmasi", className: "hidden xl:table-cell", cell: (row) => <span className="text-body">{row.payment.confirmedBy ? (row.payment.confirmedBy.type === "system" ? "Payment gateway" : row.payment.confirmedBy.name) : "–"}</span> },
    { key: "date", header: "Waktu", sort: (row) => row.payment.paidAt ?? row.payment.createdAt, cell: (row) => <span className="text-body tnum">{dateTime(row.payment.paidAt ?? row.payment.createdAt)}</span> },
    { key: "status", header: "Status", cell: (row) => <Badge tone={STATUS[row.payment.status].tone}>{STATUS[row.payment.status].label}</Badge> },
    { key: "amount", header: "Jumlah", align: "right", sort: (row) => row.payment.amount, cell: (row) => <span className="font-medium">{rupiah(row.payment.amount)}</span> },
  ];

  return (
    <>
      <PageHeader title="Pembayaran" description="Pesanan menjadi lunas hanya setelah dikonfirmasi payment gateway atau petugas yang mengecek mutasi." />
      {exceptions.length > 0 && status !== "exception" && (
        <button type="button" onClick={() => setStatus("exception")} className="flex w-full items-center justify-between gap-4 border-t bg-danger-soft px-4 py-3 text-left text-sm text-danger-ink -outline-offset-2 sm:px-6 lg:px-8">
          <span><span className="font-semibold">{exceptions.length} pembayaran perlu dicek.</span> Uangnya sudah masuk, tetapi tidak cocok dengan pesanan.</span>
          <span className="shrink-0 font-medium underline underline-offset-4">Tangani</span>
        </button>
      )}
      <div className="border-b">
        <FilterTabs label="Saring pembayaran" value={status} onChange={setStatus} options={[{ value: "semua", label: "Semua", count: matching.length }, ...(["exception", "pending", "paid", "expired", "refunded"] as const).map((value) => ({ value, label: STATUS[value].label, count: matching.filter((row) => row.payment.status === value).length }))]} />
      </div>
      <Toolbar><SearchInput value={search} onChange={setSearch} label="Cari pesanan, nama, referensi" className="w-full sm:max-w-xs" /></Toolbar>
      <DataTable
        key={`${status}-${term}`}
        label="Pembayaran"
        rows={visible}
        columns={columns}
        rowKey={(row) => row.payment.id}
        onOpen={open}
       
        mobile={(row) => (
          <>
            <span className="flex justify-between gap-3 text-sm"><span className="font-medium">{row.customer}</span><span className="font-semibold tnum">{rupiah(row.payment.amount)}</span></span>
            <span className="mt-2 flex items-center justify-between gap-3"><span className="text-xs text-muted tnum">{row.order.number}, {dateTime(row.payment.paidAt ?? row.payment.createdAt)}</span><Badge tone={STATUS[row.payment.status].tone}>{STATUS[row.payment.status].label}</Badge></span>
            {row.payment.issue && <span className="mt-2 block text-sm text-danger-ink">{row.payment.issue.note}</span>}
          </>
        )}
        empty={<EmptyState icon={Banknote} title={status === "exception" ? "Tidak ada pembayaran bermasalah" : "Tidak ada pembayaran yang cocok"}>{status === "exception" ? "Dana yang terlambat atau jumlahnya berbeda akan muncul di sini." : "Coba saringan atau kata kunci lain."}</EmptyState>}
      />
      {resolving && <ResolveDialog row={resolving} onClose={() => setResolving(null)} />}
    </>
  );
}

function ResolveDialog({ row, onClose }: { row: Row; onClose: () => void }) {
  const [note, setNote] = useState("");
  const { payment, order } = row;
  const late = payment.issue?.kind === "late";
  const resolve = useCommand("payment.resolve", { success: late ? "Dicatat sebagai dikembalikan" : `${order.number} lunas`, onSuccess: onClose });
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()} title={`Cek pembayaran ${order.number}`} description={payment.issue?.note}
      footer={<><Button onClick={onClose}>Nanti saja</Button><Button variant="primary" disabled={note.trim().length < 5} loading={resolve.isPending} onClick={() => resolve.mutate({ paymentId: payment.id, note: note.trim() })}>{late ? "Dana sudah dikembalikan" : "Terima dan tandai lunas"}</Button></>}>
      <Facts items={[["Pelanggan", row.customer], ["Total pesanan", rupiah(payment.amount)], ["Diterima", rupiah(payment.issue?.received ?? 0)], ["Selisih", rupiah((payment.issue?.received ?? 0) - payment.amount)], ["Referensi", payment.reference]]} />
      <p className="mt-5 text-sm text-body">{late ? "Pesanan tetap batal. Kembalikan dana lewat dashboard payment gateway, lalu catat di sini." : "Bila selisihnya diterima toko, pesanan akan ditandai lunas dan diteruskan ke gudang."}</p>
      <Field label="Catatan" hint="Tersimpan di riwayat pesanan" className="mt-5"><Textarea value={note} onChange={(event) => setNote(event.target.value)} placeholder={late ? "Misalnya: dikembalikan ke rekening pengirim" : "Misalnya: selisih dianggap potongan"} /></Field>
    </Dialog>
  );
}
