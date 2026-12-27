"use client";

import { Download, MessagesSquare, Pencil, Plus, Trash2, Users } from "lucide-react";
import Link from "next/link";
import { useMemo, useState, type FormEvent } from "react";
import { Button, ButtonLink } from "@/components/ui/button";
import { DataTable, FilterTabs, Toolbar, type Column } from "@/components/ui/data-table";
import { Avatar, Badge, Facts, OrderBadge, PageHeader, type Tone } from "@/components/ui/display";
import { Field, Input, SearchInput, SwitchRow, Textarea } from "@/components/ui/form";
import { Confirm, Dialog, Sheet } from "@/components/ui/overlay";
import { Async, EmptyState } from "@/components/ui/states";
import { customerStats, SEGMENT_LABEL, type CustomerStats, type Segment } from "@/domain/metrics";
import { orderTotal } from "@/domain/orders";
import type { Customer, Order } from "@/domain/types";
import { useCan, useCommand, useResource } from "@/hooks/use-data";
import { useQueryState } from "@/hooks/use-query-state";
import { download, toCsv } from "@/lib/csv";
import { ago, dateLong, dateShort, rupiah } from "@/lib/format";

interface Row extends CustomerStats { customer: Customer }

const SEGMENT_TONE: Record<Segment, Tone> = { setia: "success", aktif: "brand", baru: "brand", mulai_pergi: "warning", tidak_aktif: "neutral", calon: "neutral" };
const SEGMENT_HINT: Record<Segment, string> = {
  setia: "Enam pesanan atau lebih dan masih membeli dalam 28 hari terakhir.",
  aktif: "Membeli lebih dari sekali, terakhir dalam 28 hari.",
  baru: "Baru satu kali membeli, dalam 28 hari terakhir.",
  mulai_pergi: "Terakhir membeli 29 sampai 45 hari lalu. Waktu yang tepat untuk menyapa.",
  tidak_aktif: "Tidak membeli lebih dari 45 hari.",
  calon: "Sudah menghubungi toko, tetapi belum pernah membayar pesanan.",
};

export function CustomersPage() {
  const customers = useResource("customers");
  const orders = useResource("orders");
  return <Async queries={[customers, orders]}>{(list, orderList) => <CustomersView customers={list} orders={orderList} />}</Async>;
}

function CustomersView({ customers, orders }: { customers: Customer[]; orders: Order[] }) {
  const [segment, setSegment] = useQueryState("segmen", "semua");
  const [selectedId, setSelectedId] = useQueryState("id");
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<Customer | "new" | null>(null);
  const rows = useMemo(() => customers.map((customer): Row => ({ customer, ...customerStats(customer, orders) })), [customers, orders]);
  const term = search.trim().toLowerCase();
  const matching = rows.filter(({ customer }) => `${customer.name} ${customer.phone} ${customer.city}`.toLowerCase().includes(term));
  const visible = segment === "semua" ? matching : matching.filter((row) => row.segment === segment);
  const selected = rows.find((row) => row.customer.id === selectedId);

  const columns: Column<Row>[] = [
    { key: "name", header: "Pelanggan", sort: (row) => row.customer.name, cell: (row) => <span className="flex items-center gap-3"><Avatar name={row.customer.name} /><span><span className="block font-medium">{row.customer.name}</span><span className="block text-xs text-muted">{row.customer.phone}</span></span></span> },
    { key: "city", header: "Kota", className: "hidden lg:table-cell", sort: (row) => row.customer.city, cell: (row) => row.customer.city },
    { key: "segment", header: "Kelompok", cell: (row) => <Badge tone={SEGMENT_TONE[row.segment]}>{SEGMENT_LABEL[row.segment]}</Badge> },
    { key: "last", header: "Terakhir membeli", sort: (row) => row.lastOrder ?? "", cell: (row) => <span className="text-body">{row.lastOrder ? ago(row.lastOrder) : "Belum pernah"}</span> },
    { key: "orders", header: "Pesanan", align: "right", sort: (row) => row.orders, cell: (row) => row.orders },
    { key: "spent", header: "Total belanja", align: "right", sort: (row) => row.spent, cell: (row) => <span className="font-medium">{rupiah(row.spent)}</span> },
  ];

  return (
    <>
      <PageHeader title="Pelanggan" actions={
        <>
          <Button disabled={!visible.length} onClick={() => download("pelanggan.csv", toCsv(["Nama", "Telepon", "Kota", "Kelompok", "Pesanan", "Total belanja", "Izin promosi"], visible.map((row) => [row.customer.name, row.customer.phone, row.customer.city, SEGMENT_LABEL[row.segment], row.orders, row.spent, row.customer.consent ? "Ya" : "Tidak"])))}><Download />Ekspor CSV</Button>
          <Button variant="primary" onClick={() => setEditing("new")}><Plus />Tambah pelanggan</Button>
        </>
      } />
      <div className="border-b"><FilterTabs label="Kelompok pelanggan" value={segment} onChange={setSegment} options={[{ value: "semua", label: "Semua", count: matching.length }, ...(Object.keys(SEGMENT_LABEL) as Segment[]).map((value) => ({ value, label: SEGMENT_LABEL[value], count: matching.filter((row) => row.segment === value).length }))]} /></div>
      <Toolbar>
        <SearchInput value={search} onChange={setSearch} label="Cari nama, telepon, kota" className="w-full sm:max-w-xs" />
        {segment in SEGMENT_HINT && <p className="text-sm text-muted">{SEGMENT_HINT[segment as Segment]}</p>}
      </Toolbar>
      <DataTable key={`${segment}-${term}`} label="Pelanggan" rows={visible} columns={columns} rowKey={(row) => row.customer.id} onOpen={(row) => setSelectedId(row.customer.id)}
        mobile={(row) => <span className="flex items-center gap-3"><Avatar name={row.customer.name} /><span className="min-w-0 flex-1 text-sm"><span className="block truncate font-medium">{row.customer.name}</span><span className="block text-muted">{row.customer.city}, {row.orders} pesanan</span></span><span className="flex flex-col items-end gap-1 text-sm"><span className="font-semibold tnum">{rupiah(row.spent)}</span><Badge tone={SEGMENT_TONE[row.segment]}>{SEGMENT_LABEL[row.segment]}</Badge></span></span>}
        empty={<EmptyState icon={Users} title="Tidak ada pelanggan yang cocok">Pelanggan baru tercatat otomatis dari chat pertama mereka.</EmptyState>} />
      {selected && !editing && <CustomerSheet row={selected} orders={orders.filter((order) => order.customerId === selected.customer.id)} onEdit={() => setEditing(selected.customer)} onClose={() => setSelectedId("")} />}
      {editing && <CustomerForm customer={editing === "new" ? undefined : editing} onClose={() => setEditing(null)} />}
    </>
  );
}

function CustomerSheet({ row, orders, onEdit, onClose }: { row: Row; orders: Order[]; onEdit: () => void; onClose: () => void }) {
  const { customer } = row;
  const allowed = useCan();
  const conversation = useResource("conversations").data?.find((entry) => entry.customerId === customer.id);
  const [note, setNote] = useState("");
  const addNote = useCommand("customer.note", { success: "Catatan disimpan", onSuccess: () => setNote("") });
  const save = useCommand("customer.save", { success: "Izin promosi diperbarui" });
  const requestDelete = useCommand("customer.requestDelete", { success: "Penghapusan diajukan dan menunggu persetujuan" });
  const exportData = () => download(`data-${customer.id}.json`, JSON.stringify({ pelanggan: customer, pesanan: orders }, null, 2), "application/json");
  return (
    <Sheet open onOpenChange={(open) => !open && onClose()} title={customer.name} description={`Pelanggan sejak ${dateLong(customer.createdAt)}`}
      footer={<><Button onClick={onEdit}><Pencil />Ubah data</Button>{conversation && <ButtonLink href={`/inbox?id=${conversation.id}`} variant="primary"><MessagesSquare />Buka percakapan</ButtonLink>}</>}>
      <div className="divide-y">
        <section className="p-5">
          <dl className="grid grid-cols-3 divide-x">
            {([["Total belanja", rupiah(row.spent)], ["Pesanan lunas", row.orders], ["Rata-rata", row.orders ? rupiah(Math.round(row.spent / row.orders)) : "–"]] as const).map(([label, value]) => <div key={label} className="px-4 first:pl-0"><dt className="text-xs text-muted">{label}</dt><dd className="mt-0.5 font-semibold tnum">{value}</dd></div>)}
          </dl>
          <p className="mt-5 flex flex-wrap items-center gap-2 text-sm text-body"><Badge tone={SEGMENT_TONE[row.segment]}>{SEGMENT_LABEL[row.segment]}</Badge>{SEGMENT_HINT[row.segment]}</p>
        </section>
        <section className="p-5">
          <Facts items={[["Telepon", customer.phone], ["Alamat", `${customer.address}, ${customer.city}`]]} />
          <div className="mt-2"><SwitchRow label="Boleh menerima promosi" hint="Tanpa izin ini, pelanggan tidak pernah masuk daftar kampanye. Kabar pesanan tetap dikirim." checked={customer.consent} onCheckedChange={(consent) => save.mutate({ id: customer.id, name: customer.name, phone: customer.phone, city: customer.city, address: customer.address, consent })} /></div>
        </section>
        <section className="p-5">
          <h3 className="text-sm font-semibold">Catatan tim</h3>
          <form className="mt-3" onSubmit={(event) => { event.preventDefault(); if (note.trim()) addNote.mutate({ id: customer.id, text: note.trim() }); }}>
            <Textarea aria-label="Catatan baru" rows={2} value={note} onChange={(event) => setNote(event.target.value)} placeholder="Tulis hal yang berguna untuk percakapan berikutnya" />
            <Button type="submit" size="sm" className="mt-2" disabled={!note.trim()} loading={addNote.isPending}>Simpan catatan</Button>
          </form>
          <ul className="mt-3 space-y-3 text-sm">{customer.notes.map((entry) => <li key={entry.id} className="border-l-2 border-line-strong pl-3">{entry.text}<span className="block text-xs text-muted">{entry.by}, {dateShort(entry.at)}</span></li>)}</ul>
        </section>
        <section className="p-5">
          <h3 className="text-sm font-semibold">Pesanan</h3>
          {orders.length ? <ul className="mt-2 divide-y">{orders.slice(0, 10).map((order) => <li key={order.id}><Link href={`/orders?id=${order.id}`} className="flex items-center justify-between gap-3 py-3 text-sm hover:text-brand-strong"><span><span className="block font-medium tnum">{order.number}</span><span className="text-xs text-muted">{dateShort(order.createdAt)}</span></span><span className="flex items-center gap-3"><OrderBadge status={order.status} /><span className="w-24 text-right tnum">{rupiah(orderTotal(order))}</span></span></Link></li>)}</ul> : <p className="mt-2 text-sm text-muted">Belum pernah memesan.</p>}
        </section>
        {allowed("customers", "manage") && (
          <section className="p-5">
            <h3 className="text-sm font-semibold">Data pribadi</h3>
            <p className="mt-1 text-sm text-muted">Untuk memenuhi permintaan pelanggan atas datanya sendiri.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button size="sm" onClick={exportData}><Download />Unduh datanya</Button>
              <Confirm danger title={`Ajukan penghapusan data ${customer.name}?`} description="Setelah disetujui Pemilik atau Supervisor, identitas dan isi chat dihapus permanen. Catatan transaksi tetap ada tanpa nama." action="Ajukan penghapusan" onConfirm={() => requestDelete.mutate({ id: customer.id })} trigger={<Button size="sm" variant="danger-outline"><Trash2 />Hapus data pribadi</Button>} />
            </div>
          </section>
        )}
      </div>
    </Sheet>
  );
}

function CustomerForm({ customer, onClose }: { customer?: Customer; onClose: () => void }) {
  const [values, setValues] = useState({ name: customer?.name ?? "", phone: customer?.phone ?? "", city: customer?.city ?? "", address: customer?.address ?? "", consent: customer?.consent ?? false });
  const [tried, setTried] = useState(false);
  const save = useCommand("customer.save", { success: customer ? "Data pelanggan disimpan" : "Pelanggan ditambahkan", onSuccess: onClose });
  const errors = {
    name: values.name.trim().length < 3 ? "Nama minimal 3 huruf." : undefined,
    phone: !/^(\+62|0)8[\d-]{8,14}$/.test(values.phone.trim()) ? "Tulis nomor ponsel, misalnya 0812-0000-1234." : undefined,
    city: values.city.trim().length < 3 ? "Isi kota." : undefined,
  };
  const set = (key: "name" | "phone" | "city" | "address") => (event: { target: { value: string } }) => setValues({ ...values, [key]: event.target.value });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    setTried(true);
    if (!Object.values(errors).some(Boolean)) save.mutate({ id: customer?.id, ...values });
  };
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()} title={customer ? "Ubah data pelanggan" : "Tambah pelanggan"} footer={<><Button onClick={onClose}>Batal</Button><Button type="submit" form="customer-form" variant="primary" loading={save.isPending}>Simpan pelanggan</Button></>}>
      <form id="customer-form" onSubmit={submit} noValidate className="space-y-5">
        <Field label="Nama" error={tried ? errors.name : undefined}><Input value={values.name} onChange={set("name")} autoComplete="off" /></Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Nomor ponsel" error={tried ? errors.phone : undefined}><Input type="tel" value={values.phone} onChange={set("phone")} autoComplete="off" /></Field>
          <Field label="Kota" error={tried ? errors.city : undefined}><Input value={values.city} onChange={set("city")} autoComplete="off" /></Field>
        </div>
        <Field label="Alamat" optional><Textarea value={values.address} onChange={set("address")} /></Field>
        <SwitchRow label="Pelanggan mengizinkan promosi" hint="Nyalakan hanya bila pelanggan menyatakannya sendiri." checked={values.consent} onCheckedChange={(consent) => setValues({ ...values, consent })} />
      </form>
    </Dialog>
  );
}
