"use client";

import { MapPin, PackageCheck, Pencil } from "lucide-react";
import { useState } from "react";
import { Button, IconButton } from "@/components/ui/button";
import { FilterTabs } from "@/components/ui/data-table";
import { PageHeader } from "@/components/ui/display";
import { Field, Input } from "@/components/ui/form";
import { Dialog } from "@/components/ui/overlay";
import { Async, EmptyState } from "@/components/ui/states";
import type { Customer, Order, OrderStatus, ShippingZone } from "@/domain/types";
import { useCan, useCommand, useResource } from "@/hooks/use-data";
import { useQueryState } from "@/hooks/use-query-state";
import { ago, rupiah } from "@/lib/format";
import { ShipDialog } from "./ship-dialog";

type Tab = "paid" | "processing" | "shipped" | "tarif";

export function ShippingPage() {
  const orders = useResource("orders");
  const customers = useResource("customers");
  const zones = useResource("zones");
  return <Async queries={[orders, customers, zones]}>{(list, people, zoneList) => <ShippingView orders={list} customers={people} zones={zoneList} />}</Async>;
}

function ShippingView({ orders, customers, zones }: { orders: Order[]; customers: Customer[]; zones: ShippingZone[] }) {
  const [tab, setTab] = useQueryState("tab", "paid");
  const count = (status: OrderStatus) => orders.filter((order) => order.status === status).length;
  return (
    <>
      <PageHeader title="Pengiriman" description="Pesanan lunas yang siap dikemas, dari yang paling lama menunggu." />
      <div className="border-b">
        <FilterTabs label="Tahap pengiriman" value={tab as Tab} onChange={setTab} options={[
          { value: "paid", label: "Siap dikemas", count: count("paid") },
          { value: "processing", label: "Dikemas", count: count("processing") },
          { value: "shipped", label: "Dikirim", count: count("shipped") },
          { value: "tarif", label: "Tarif ongkir" },
        ]} />
      </div>
      {tab === "tarif" ? <Zones zones={zones} /> : <PackingList key={tab} status={tab as OrderStatus} orders={orders} customers={customers} />}
    </>
  );
}

function PackingList({ status, orders, customers }: { status: OrderStatus; orders: Order[]; customers: Customer[] }) {
  const allowed = useCan();
  const [shipping, setShipping] = useState<Order | null>(null);
  const move = useCommand("order.transition", { success: (_, input) => (input.to === "processing" ? "Pesanan mulai dikemas" : "Pesanan ditandai diterima") });
  const list = orders.filter((order) => order.status === status).sort((a, b) => (a.paidAt ?? "").localeCompare(b.paidAt ?? ""));
  if (!list.length) return <EmptyState icon={PackageCheck} title="Tidak ada pesanan di tahap ini">Pesanan pindah ke sini begitu tahap sebelumnya selesai.</EmptyState>;
  return (
    <>
      <ul className="divide-y border-b">
        {list.map((order) => {
          const customer = customers.find((entry) => entry.id === order.customerId);
          return (
            <li key={order.id} className="grid items-start gap-x-8 gap-y-4 px-4 py-5 sm:px-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)_auto] lg:px-8">
              <div className="text-sm">
                <p className="flex items-baseline gap-2"><span className="font-semibold tnum">{order.number}</span><span className="text-muted">lunas {order.paidAt && ago(order.paidAt).toLowerCase()}</span></p>
                <ul className="mt-2 space-y-1">
                  {order.items.map((item) => <li key={item.variantId}><span className="inline-block w-7 font-semibold tnum">{item.qty} x</span>{item.productName}, {item.variantLabel}<span className="block pl-7 text-xs text-muted">{item.sku}</span></li>)}
                </ul>
              </div>
              <div className="flex gap-2.5 text-sm">
                <MapPin className="mt-0.5 size-4 shrink-0 text-muted" aria-hidden />
                <div><p className="font-medium">{customer?.name}</p><p className="text-body">{order.address}, {order.city}</p><p className="mt-1 text-muted">{order.tracking ? `${order.courier}, ${order.tracking}` : customer?.phone}</p></div>
              </div>
              {allowed("shipping", "manage") && (
                <div className="max-md:[&>button]:w-full">
                  {status === "paid" && <Button variant="primary" loading={move.isPending && move.variables.id === order.id} onClick={() => move.mutate({ id: order.id, to: "processing" })}>Mulai kemas</Button>}
                  {status === "processing" && <Button variant="primary" onClick={() => setShipping(order)}>Masukkan resi</Button>}
                  {status === "shipped" && <Button loading={move.isPending && move.variables.id === order.id} onClick={() => move.mutate({ id: order.id, to: "completed" })}>Tandai diterima</Button>}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <ShipDialog order={shipping} onClose={() => setShipping(null)} />
    </>
  );
}

function Zones({ zones }: { zones: ShippingZone[] }) {
  const allowed = useCan();
  const [editing, setEditing] = useState<ShippingZone | null>(null);
  return (
    <>
      <p className="max-w-2xl px-4 py-5 text-sm text-body sm:px-6 lg:px-8">AI memakai tarif ini saat menghitung total. Kota yang tidak tercantum selalu diserahkan ke petugas, tidak pernah ditebak.</p>
      <ul className="divide-y border-y">
        {zones.map((zone) => (
          <li key={zone.id} className="flex flex-wrap items-center gap-x-6 gap-y-1 px-4 py-4 text-sm sm:px-6 lg:px-8">
            <div className="min-w-0 flex-1 basis-56"><p className="font-medium">{zone.name}</p><p className="text-muted">{zone.cities.join(", ")}</p></div>
            <p className="w-24 text-body">{zone.eta}</p>
            <p className="w-24 font-semibold tnum sm:text-right">{rupiah(zone.price)}</p>
            {allowed("shipping", "manage") && <IconButton label={`Ubah tarif ${zone.name}`} onClick={() => setEditing(zone)}><Pencil /></IconButton>}
          </li>
        ))}
      </ul>
      {editing && <ZoneDialog key={editing.id} zone={editing} onClose={() => setEditing(null)} />}
    </>
  );
}

function ZoneDialog({ zone, onClose }: { zone: ShippingZone; onClose: () => void }) {
  const [price, setPrice] = useState(String(zone.price));
  const [eta, setEta] = useState(zone.eta);
  const save = useCommand("zone.save", { success: `Tarif ${zone.name} disimpan`, onSuccess: onClose });
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()} title={`Tarif ${zone.name}`} description="Berlaku untuk pesanan baru"
      footer={<><Button onClick={onClose}>Batal</Button><Button variant="primary" disabled={!price || !eta.trim()} loading={save.isPending} onClick={() => save.mutate({ id: zone.id, price: Number(price), eta: eta.trim() })}>Simpan tarif</Button></>}>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Ongkir (Rp)"><Input inputMode="numeric" value={price} onChange={(event) => setPrice(event.target.value.replace(/\D/g, ""))} /></Field>
        <Field label="Perkiraan tiba"><Input value={eta} onChange={(event) => setEta(event.target.value)} /></Field>
      </div>
    </Dialog>
  );
}
