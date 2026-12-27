"use client";

import { Boxes, History } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { DataTable, FilterTabs, Toolbar, type Column } from "@/components/ui/data-table";
import { Badge, Facts, PageHeader, ProductThumb, SectionHeader } from "@/components/ui/display";
import { Field, Input, SearchInput, Segmented, Select } from "@/components/ui/form";
import { Sheet } from "@/components/ui/overlay";
import { Async, EmptyState } from "@/components/ui/states";
import { available, stockLevel, variantLabel } from "@/domain/catalog";
import type { MovementKind, Product, StockMovement, Variant } from "@/domain/types";
import { useCan, useCommand, useResource } from "@/hooks/use-data";
import { useQueryState } from "@/hooks/use-query-state";
import { dateTime } from "@/lib/format";

interface Row { product: Product; variant: Variant }
type Tab = "stok" | "riwayat";

const LEVEL = { out: { tone: "danger", label: "Habis" }, low: { tone: "warning", label: "Menipis" }, ok: { tone: "success", label: "Aman" } } as const;
const MOVEMENT: Record<MovementKind, string> = { in: "Stok masuk", out: "Dikirim", reserve: "Ditahan", release: "Dilepas", adjust: "Penyesuaian" };
const signed = (movement: StockMovement) => (movement.kind === "reserve" || movement.kind === "release" ? String(movement.qty) : movement.qty > 0 ? `+${movement.qty}` : String(movement.qty));

export function InventoryPage() {
  const products = useResource("products");
  const movements = useResource("movements");
  return <Async queries={[products, movements]}>{(list, log) => <InventoryView products={list} movements={log} />}</Async>;
}

function InventoryView({ products, movements }: { products: Product[]; movements: StockMovement[] }) {
  const [tab, setTab] = useQueryState("tab", "stok");
  const [level, setLevel] = useQueryState("level", "semua");
  const [selectedId, setSelectedId] = useQueryState("id");
  const [search, setSearch] = useState("");
  const all = products.filter((product) => product.status === "active").flatMap((product) => product.variants.map((variant): Row => ({ product, variant })));
  const nameOf = new Map(products.flatMap((product) => product.variants.map((variant) => [variant.id, `${product.name} ${variantLabel(variant)}`])));
  const term = search.trim().toLowerCase();
  const rows = all.filter(({ product, variant }) => `${product.name} ${variantLabel(variant)} ${variant.sku}`.toLowerCase().includes(term)).filter(({ variant }) => level === "semua" || stockLevel(variant) !== "ok");
  const log = movements.filter((movement) => `${nameOf.get(movement.variantId)} ${movement.source}`.toLowerCase().includes(term));
  const selected = all.find((row) => row.variant.id === selectedId);

  const columns: Column<Row>[] = [
    { key: "name", header: "Varian", sort: (row) => row.product.name, cell: (row) => <span className="flex items-center gap-3"><ProductThumb kind={row.product.kind} hex={row.variant.hex} photo={row.product.photo} name={row.product.name} className="size-10" /><span><span className="block font-medium">{row.product.name}</span><span className="block text-xs text-muted">{variantLabel(row.variant)}</span></span></span> },
    { key: "sku", header: "SKU", className: "hidden lg:table-cell", cell: (row) => <span className="text-body">{row.variant.sku}</span> },
    { key: "level", header: "Kondisi", cell: (row) => <Badge tone={LEVEL[stockLevel(row.variant)].tone}>{LEVEL[stockLevel(row.variant)].label}</Badge> },
    { key: "onHand", header: "Fisik", align: "right", sort: (row) => row.variant.onHand, cell: (row) => row.variant.onHand },
    { key: "reserved", header: "Ditahan", align: "right", sort: (row) => row.variant.reserved, cell: (row) => row.variant.reserved || <span className="text-muted">0</span> },
    { key: "safety", header: "Pengaman", align: "right", className: "hidden lg:table-cell", cell: (row) => row.variant.safety },
    { key: "available", header: "Tersedia", align: "right", sort: (row) => available(row.variant), cell: (row) => <span className="font-semibold">{available(row.variant)}</span> },
  ];
  const logColumns: Column<StockMovement>[] = [
    { key: "at", header: "Waktu", cell: (row) => <span className="tnum">{dateTime(row.at)}</span> },
    { key: "variant", header: "Varian", cell: (row) => nameOf.get(row.variantId) ?? "Varian dihapus" },
    { key: "kind", header: "Jenis", cell: (row) => MOVEMENT[row.kind] },
    { key: "source", header: "Sumber", cell: (row) => <span className="text-body">{row.source}</span> },
    { key: "actor", header: "Oleh", className: "hidden lg:table-cell", cell: (row) => <span className="text-body">{row.actor.name}</span> },
    { key: "qty", header: "Jumlah", align: "right", cell: (row) => <span className="font-medium">{signed(row)}</span> },
  ];

  return (
    <>
      <PageHeader title="Stok" description="Tersedia = stok fisik dikurangi yang ditahan pesanan dan stok pengaman. AI hanya menjual yang tersedia." />
      <div className="border-b"><FilterTabs label="Tampilan stok" value={tab as Tab} onChange={setTab} options={[{ value: "stok", label: "Stok per varian", count: all.length }, { value: "riwayat", label: "Riwayat pergerakan" }]} /></div>
      <Toolbar>
        <SearchInput value={search} onChange={setSearch} label={tab === "stok" ? "Cari varian atau SKU" : "Cari varian atau nomor pesanan"} className="min-w-0 flex-1 max-sm:basis-full sm:max-w-xs" />
        {tab === "stok" && <Segmented label="Kondisi stok" value={level} onChange={setLevel} options={[{ value: "semua", label: "Semua" }, { value: "perlu", label: `Perlu diisi (${all.filter((row) => stockLevel(row.variant) !== "ok").length})` }]} className="max-sm:w-full" />}
      </Toolbar>
      {tab === "stok" ? (
        <DataTable key={`${term}-${level}`} label="Stok" rows={rows} columns={columns} rowKey={(row) => row.variant.id} onOpen={(row) => setSelectedId(row.variant.id)}
          mobile={(row) => (
            <span className="flex items-center gap-3">
              <ProductThumb kind={row.product.kind} hex={row.variant.hex} photo={row.product.photo} name={row.product.name} />
              <span className="min-w-0 flex-1 text-sm"><span className="block truncate font-medium">{row.product.name}</span><span className="block text-muted">{variantLabel(row.variant)}</span><span className="mt-1 block text-xs text-muted tnum">Fisik {row.variant.onHand}, ditahan {row.variant.reserved}</span></span>
              <span className="flex flex-col items-end gap-1"><span className="text-lg font-semibold tnum">{available(row.variant)}</span><Badge tone={LEVEL[stockLevel(row.variant)].tone}>{LEVEL[stockLevel(row.variant)].label}</Badge></span>
            </span>
          )}
          empty={<EmptyState icon={Boxes} title={level === "perlu" && !term ? "Semua stok aman" : "Tidak ada varian yang cocok"}>{level === "perlu" && !term ? "Tidak ada varian di bawah batas minimum." : "Coba nama produk atau SKU lain."}</EmptyState>} />
      ) : (
        <DataTable key={term} label="Riwayat stok" rows={log} columns={logColumns} rowKey={(row) => row.id} pageSize={15}
          mobile={(row) => <div className="flex justify-between gap-4 text-sm"><span><span className="block font-medium">{nameOf.get(row.variantId) ?? "Varian dihapus"}</span><span className="block text-muted">{MOVEMENT[row.kind]}, {row.source}</span><span className="block text-xs text-muted">{dateTime(row.at)}, {row.actor.name}</span></span><span className="font-semibold tnum">{signed(row)}</span></div>}
          empty={<EmptyState icon={History} title="Tidak ada pergerakan yang cocok">Setiap perubahan stok tercatat di sini beserta sumbernya.</EmptyState>} />
      )}
      {selected && <VariantSheet key={selected.variant.id} row={selected} movements={movements.filter((movement) => movement.variantId === selected.variant.id)} onClose={() => setSelectedId("")} />}
    </>
  );
}

const REASONS = ["Penerimaan barang", "Hasil hitung ulang", "Barang rusak", "Barang hilang", "Retur pelanggan"];

function VariantSheet({ row, movements, onClose }: { row: Row; movements: StockMovement[]; onClose: () => void }) {
  const { product, variant } = row;
  const allowed = useCan();
  const [direction, setDirection] = useState<"tambah" | "kurang">("tambah");
  const [qty, setQty] = useState("");
  const [reason, setReason] = useState(REASONS[0]!);
  const [min, setMin] = useState(String(variant.min));
  const [safety, setSafety] = useState(String(variant.safety));
  const adjust = useCommand("stock.adjust", { success: "Stok diperbarui", onSuccess: () => setQty("") });
  const limits = useCommand("stock.limits", { success: "Batas stok disimpan" });
  const change = (direction === "tambah" ? 1 : -1) * Number(qty || 0);
  const tooLow = variant.onHand + change < variant.reserved;
  const numeric = (set: (value: string) => void) => (event: { target: { value: string } }) => set(event.target.value.replace(/\D/g, "").slice(0, 5));
  return (
    <Sheet open onOpenChange={(open) => !open && onClose()} title={`${product.name}, ${variantLabel(variant)}`} description={variant.sku}>
      <div className="divide-y">
        <section className="p-5">
          <dl className="grid grid-cols-4 divide-x text-center">
            {([["Fisik", variant.onHand], ["Ditahan", variant.reserved], ["Pengaman", variant.safety], ["Tersedia", available(variant)]] as const).map(([label, value], index) => <div key={label}><dt className="text-xs text-muted">{label}</dt><dd className={`mt-0.5 text-xl font-semibold tnum ${index === 3 ? "text-brand-strong" : ""}`}>{value}</dd></div>)}
          </dl>
        </section>
        {allowed("inventory", "manage") && (
          <>
            <form className="space-y-4 p-5" onSubmit={(event) => { event.preventDefault(); if (change && !tooLow) adjust.mutate({ variantId: variant.id, qty: change, reason }); }}>
              <h3 className="text-sm font-semibold">Ubah stok fisik</h3>
              <Segmented label="Arah perubahan" value={direction} onChange={(value) => { setDirection(value); setReason(value === "tambah" ? REASONS[0]! : REASONS[1]!); }} options={[{ value: "tambah", label: "Tambah" }, { value: "kurang", label: "Kurangi" }]} className="w-full" />
              <div className="grid grid-cols-2 gap-4">
                <Field label="Jumlah" error={change && tooLow ? `${variant.reserved} sedang ditahan pesanan.` : undefined}><Input inputMode="numeric" value={qty} onChange={numeric(setQty)} placeholder="0" /></Field>
                <Field label="Alasan"><Select value={reason} onChange={(event) => setReason(event.target.value)}>{REASONS.filter((name) => (direction === "tambah" ? !["Barang rusak", "Barang hilang"].includes(name) : !["Penerimaan barang", "Retur pelanggan"].includes(name))).map((name) => <option key={name}>{name}</option>)}</Select></Field>
              </div>
              <Button type="submit" variant="primary" disabled={!change || tooLow} loading={adjust.isPending}>{change ? `Simpan, stok fisik jadi ${Math.max(0, variant.onHand + change)}` : "Simpan perubahan"}</Button>
            </form>
            <form className="space-y-4 p-5" onSubmit={(event) => { event.preventDefault(); limits.mutate({ variantId: variant.id, min: Number(min || 0), safety: Number(safety || 0) }); }}>
              <h3 className="text-sm font-semibold">Batas stok</h3>
              <div className="grid grid-cols-2 gap-4">
                <Field label="Stok minimum" hint="Peringatan muncul di angka ini"><Input inputMode="numeric" value={min} onChange={numeric(setMin)} /></Field>
                <Field label="Stok pengaman" hint="Tidak dijual, untuk selisih dengan marketplace"><Input inputMode="numeric" value={safety} onChange={numeric(setSafety)} /></Field>
              </div>
              <Button type="submit" loading={limits.isPending} disabled={Number(min) === variant.min && Number(safety) === variant.safety}>Simpan batas</Button>
            </form>
          </>
        )}
        <section className="p-5">
          <SectionHeader title="Riwayat varian ini" />
          {movements.length ? <ul className="mt-2 divide-y text-sm">{movements.slice(0, 12).map((movement) => <li key={movement.id} className="flex justify-between gap-4 py-2.5"><span>{MOVEMENT[movement.kind]}, {movement.source}<span className="block text-xs text-muted">{dateTime(movement.at)}, {movement.actor.name}</span></span><span className="font-medium tnum">{signed(movement)}</span></li>)}</ul> : <Facts items={[["Riwayat", "Belum ada pergerakan"]]} className="mt-3" />}
        </section>
      </div>
    </Sheet>
  );
}
