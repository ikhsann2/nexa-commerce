"use client";

import { ArrowLeft, FileX, Printer } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/button";
import { OrderBadge } from "@/components/ui/display";
import { Async, EmptyState } from "@/components/ui/states";
import { orderTotal, subtotal } from "@/domain/orders";
import { useResource } from "@/hooks/use-data";
import { useQueryState } from "@/hooks/use-query-state";
import { dateLong, rupiah } from "@/lib/format";

export function InvoicePage() {
  const [id] = useQueryState("id");
  const orders = useResource("orders");
  const customers = useResource("customers");
  const settings = useResource("settings");
  return (
    <Async queries={[orders, customers, settings]}>
      {(orderList, customerList, store) => {
        const order = orderList.find((entry) => entry.id === id);
        if (!order) return <EmptyState icon={FileX} title="Invoice tidak ditemukan" action={<ButtonLink href="/orders">Buka daftar pesanan</ButtonLink>} />;
        const customer = customerList.find((entry) => entry.id === order.customerId);
        return (
          <article className="mx-auto max-w-3xl px-4 py-6 sm:px-6">
            <div className="no-print mb-8 flex justify-between gap-2">
              <ButtonLink href={`/orders?id=${order.id}`} variant="ghost"><ArrowLeft />Kembali</ButtonLink>
              <Button variant="primary" onClick={() => window.print()}><Printer />Cetak atau simpan PDF</Button>
            </div>
            <header className="flex flex-wrap items-start justify-between gap-6 border-b-2 border-navy pb-6">
              <div><p className="text-lg font-semibold">{store.storeName}</p><p className="mt-1 text-sm text-muted">{store.address}</p></div>
              <div className="sm:text-right"><h1 className="text-2xl font-semibold tracking-tight">Invoice {order.number}</h1><p className="mt-1 text-sm text-muted">{dateLong(order.createdAt)}</p></div>
            </header>
            <div className="flex flex-wrap items-start justify-between gap-6 py-6 text-sm">
              <div><p className="text-muted">Untuk</p><p className="mt-1 font-medium">{customer?.name}</p><p className="max-w-xs">{order.address}, {order.city}</p></div>
              <OrderBadge status={order.status} />
            </div>
            <table className="w-full text-sm">
              <thead><tr className="border-b text-left text-muted"><th scope="col" className="py-2 font-medium">Produk</th><th scope="col" className="py-2 text-right font-medium">Jumlah</th><th scope="col" className="py-2 text-right font-medium">Harga</th></tr></thead>
              <tbody>{order.items.map((item) => <tr key={item.variantId} className="border-b"><td className="py-3 pr-3"><span className="block font-medium">{item.productName}</span><span className="text-muted">{item.variantLabel}</span></td><td className="py-3 text-right tnum">{item.qty}</td><td className="py-3 text-right tnum">{rupiah(item.qty * item.price)}</td></tr>)}</tbody>
            </table>
            <dl className="mt-5 ml-auto max-w-xs space-y-1.5 text-sm tnum">
              <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd>{rupiah(subtotal(order.items))}</dd></div>
              {order.discount > 0 && <div className="flex justify-between"><dt className="text-muted">Diskon</dt><dd>{rupiah(-order.discount)}</dd></div>}
              <div className="flex justify-between"><dt className="text-muted">Ongkir</dt><dd>{rupiah(order.shippingCost)}</dd></div>
              <div className="flex justify-between border-t pt-2 text-lg font-semibold"><dt>Total</dt><dd>{rupiah(orderTotal(order))}</dd></div>
            </dl>
            <p className="mt-12 text-sm text-muted">Contoh dari mode demo, bukan bukti transaksi. Invoice ini bukan faktur pajak.</p>
          </article>
        );
      }}
    </Async>
  );
}
