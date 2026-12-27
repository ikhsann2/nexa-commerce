"use client";

import { Download, PackageSearch, Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { DataTable, FilterTabs, Toolbar, type Column } from "@/components/ui/data-table";
import { ChannelTag, OrderBadge, PageHeader } from "@/components/ui/display";
import { SearchInput, Select } from "@/components/ui/form";
import { OrderTrail } from "@/components/ui/order-trail";
import { Async, EmptyState } from "@/components/ui/states";
import { itemSummary, ORDER_STATUSES, orderTotal, STATUS_LABEL } from "@/domain/orders";
import type { Channel, Customer, Order, OrderStatus } from "@/domain/types";
import { useCan, useResource } from "@/hooks/use-data";
import { useQueryState } from "@/hooks/use-query-state";
import { download, toCsv } from "@/lib/csv";
import { ago, dateTime, rupiah, toDateInput } from "@/lib/format";
import { OrderDetail } from "./order-detail";
import { OrderForm } from "./order-form";

export function OrdersPage() {
  const orders = useResource("orders");
  const customers = useResource("customers");
  return <Async queries={[orders, customers]}>{(list, people) => <OrdersView orders={list} customers={people} />}</Async>;
}

function OrdersView({ orders, customers }: { orders: Order[]; customers: Customer[] }) {
  const allowed = useCan();
  const [status, setStatus] = useQueryState("status", "semua");
  const [selectedId, setSelectedId] = useQueryState("id");
  const [search, setSearch] = useState("");
  const [channel, setChannel] = useState<Channel | "">("");
  const [creating, setCreating] = useState(false);
  const names = useMemo(() => new Map(customers.map((customer) => [customer.id, customer.name])), [customers]);
  const nameOf = (order: Order) => names.get(order.customerId) ?? "Pelanggan";

  const term = search.trim().toLowerCase();
  const matching = orders.filter((order) => (!channel || order.channel === channel) && (!term || `${order.number} ${nameOf(order)} ${order.tracking ?? ""} ${order.items.map((item) => `${item.productName} ${item.sku}`).join(" ")}`.toLowerCase().includes(term)));
  const visible = status === "semua" ? matching : matching.filter((order) => order.status === status);
  const selected = orders.find((order) => order.id === selectedId);

  const columns: Column<Order>[] = [
    { key: "number", header: "Pesanan", sort: (order) => order.number, cell: (order) => <><span className="block font-medium tnum">{order.number}</span><span className="block text-xs text-muted">{ago(order.createdAt)}</span></> },
    { key: "customer", header: "Pelanggan", sort: nameOf, cell: (order) => <><span className="block">{nameOf(order)}</span><span className="block text-xs text-muted">{order.city}</span></> },
    { key: "items", header: "Isi", className: "hidden xl:table-cell max-w-56", cell: (order) => <span className="block truncate text-body">{itemSummary(order.items)}</span> },
    { key: "channel", header: "Kanal", className: "hidden lg:table-cell", cell: (order) => <ChannelTag channel={order.channel} /> },
    { key: "trail", header: "Jejak", cell: (order) => <OrderTrail status={order.status} /> },
    { key: "status", header: "Status", cell: (order) => <OrderBadge status={order.status} /> },
    { key: "total", header: "Total", align: "right", sort: orderTotal, cell: (order) => <span className="font-medium">{rupiah(orderTotal(order))}</span> },
  ];

  const exportCsv = () => download(
    `pesanan-${toDateInput(new Date())}.csv`,
    toCsv(["Nomor", "Tanggal", "Pelanggan", "Kota", "Kanal", "Isi", "Diskon", "Ongkir", "Total", "Status"], visible.map((order) => [order.number, dateTime(order.createdAt), nameOf(order), order.city, order.channel, order.items.map((item) => `${item.qty}x ${item.sku}`).join(" | "), order.discount, order.shippingCost, orderTotal(order), STATUS_LABEL[order.status]])),
  );

  return (
    <>
      <PageHeader
        title="Pesanan"
        actions={
          <>
            <Button onClick={exportCsv} disabled={!visible.length}><Download />Ekspor CSV</Button>
            {allowed("orders", "manage") && <Button variant="primary" onClick={() => setCreating(true)}><Plus />Buat pesanan</Button>}
          </>
        }
      />
      <div className="border-b">
        <FilterTabs label="Saring status" value={status as OrderStatus | "semua"} onChange={setStatus} options={[{ value: "semua", label: "Semua", count: matching.length }, ...ORDER_STATUSES.map((value) => ({ value, label: STATUS_LABEL[value], count: matching.filter((order) => order.status === value).length }))]} />
      </div>
      <Toolbar>
        <SearchInput value={search} onChange={setSearch} label="Cari nomor, nama, produk, resi" className="min-w-0 flex-1 max-sm:basis-full sm:max-w-xs" />
        <Select aria-label="Kanal" value={channel} onChange={(event) => setChannel(event.target.value as Channel | "")} wrapperClassName="max-sm:w-full sm:w-40">
          <option value="">Semua kanal</option>
          <option value="whatsapp">WhatsApp</option>
          <option value="instagram">Instagram</option>
          <option value="website">Website</option>
        </Select>
      </Toolbar>
      <DataTable
        key={`${status}-${term}-${channel}`}
        label="Pesanan"
        rows={visible}
        columns={columns}
        rowKey={(order) => order.id}
        onOpen={(order) => setSelectedId(order.id)}
       
        mobile={(order) => (
          <>
            <span className="flex items-start justify-between gap-3">
              <span className="min-w-0"><span className="block truncate text-sm font-medium">{nameOf(order)}</span><span className="text-xs text-muted tnum">{order.number}, {ago(order.createdAt)}</span></span>
              <span className="text-sm font-semibold tnum">{rupiah(orderTotal(order))}</span>
            </span>
            <span className="mt-1.5 block truncate text-sm text-body">{itemSummary(order.items)}</span>
            <span className="mt-2.5 flex items-center justify-between gap-3"><OrderTrail status={order.status} /><OrderBadge status={order.status} /></span>
          </>
        )}
        empty={<EmptyState icon={PackageSearch} title={term || channel ? "Tidak ada pesanan yang cocok" : "Belum ada pesanan pada status ini"} action={(term || channel) && <Button onClick={() => { setSearch(""); setChannel(""); }}>Hapus saringan</Button>}>Pesanan dari chat dan pesanan yang dibuat petugas muncul di sini.</EmptyState>}
      />
      {selected && <OrderDetail order={selected} customer={customers.find((customer) => customer.id === selected.customerId)} onClose={() => setSelectedId("")} />}
      <OrderForm open={creating} onOpenChange={setCreating} onCreated={setSelectedId} />
    </>
  );
}
