"use client";

import { Archive, Download, Ellipsis, FileUp, Pencil, Plus, RotateCcw, Shirt } from "lucide-react";
import { useState } from "react";
import { Button, IconButton } from "@/components/ui/button";
import { DataTable, FilterTabs, Toolbar, type Column } from "@/components/ui/data-table";
import { Badge, PageHeader, ProductThumb } from "@/components/ui/display";
import { SearchInput, Select } from "@/components/ui/form";
import { Menu, MenuItem, Sheet } from "@/components/ui/overlay";
import { Async, EmptyState } from "@/components/ui/states";
import { available, promoActive, sellPrice, stockLevel, variantLabel } from "@/domain/catalog";
import type { Product } from "@/domain/types";
import { useCan, useCommand, useResource } from "@/hooks/use-data";
import { useQueryState } from "@/hooks/use-query-state";
import { download, toCsv } from "@/lib/csv";
import { dateShort, rupiah } from "@/lib/format";
import { ImportDialog } from "./import-dialog";
import { ProductForm } from "./product-form";

const totalStock = (product: Product) => product.variants.reduce((sum, variant) => sum + available(variant), 0);

function priceRange(product: Product): string {
  const prices = product.variants.map((variant) => sellPrice(product, variant));
  const [min, max] = [Math.min(...prices), Math.max(...prices)];
  return min === max ? rupiah(min) : `${rupiah(min)} – ${rupiah(max)}`;
}

export function ProductsPage() {
  const products = useResource("products");
  return <Async queries={[products]}>{(list) => <ProductsView products={list} />}</Async>;
}

function ProductsView({ products }: { products: Product[] }) {
  const allowed = useCan();
  const canEdit = allowed("products", "manage");
  const [status, setStatus] = useQueryState("status", "active");
  const [selectedId, setSelectedId] = useQueryState("id");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [editing, setEditing] = useState<Product | "new" | null>(null);
  const [importing, setImporting] = useState(false);
  const categories = [...new Set(products.map((product) => product.category))].sort();
  const term = search.trim().toLowerCase();
  const matching = products.filter((product) => (!category || product.category === category) && `${product.name} ${product.category} ${product.variants.map((variant) => `${variant.sku} ${variant.color}`).join(" ")}`.toLowerCase().includes(term));
  const visible = matching.filter((product) => product.status === status);
  const selected = products.find((product) => product.id === selectedId);

  const exportCsv = () => download("katalog.csv", toCsv(["nama", "kategori", "sku", "warna", "ukuran", "harga", "stok"], visible.flatMap((product) => product.variants.map((variant) => [product.name, product.category, variant.sku, variant.color, variant.size, variant.price, variant.onHand]))));

  const columns: Column<Product>[] = [
    {
      key: "name", header: "Produk", sort: (product) => product.name,
      cell: (product) => (
        <span className="flex items-center gap-3">
          <ProductThumb kind={product.kind} hex={product.variants[0]!.hex} photo={product.photo} name={product.name} />
          <span><span className="block font-medium">{product.name}</span><span className="block text-xs text-muted">{product.category}</span></span>
        </span>
      ),
    },
    { key: "colors", header: "Varian", cell: (product) => <Swatches product={product} /> },
    { key: "price", header: "Harga", sort: (product) => Math.min(...product.variants.map((variant) => sellPrice(product, variant))), cell: (product) => <span className="tnum">{priceRange(product)}{promoActive(product) && <span className="block text-xs text-success-ink">Promo {product.promo!.percent}% sampai {dateShort(product.promo!.until)}</span>}</span> },
    { key: "health", header: "Kondisi stok", className: "hidden lg:table-cell", cell: (product) => <StockHealth product={product} /> },
    { key: "stock", header: "Tersedia", align: "right", sort: totalStock, cell: (product) => <span className="font-medium">{totalStock(product)}</span> },
  ];

  return (
    <>
      <PageHeader title="Produk" description="AI menjawab harga dan ketersediaan hanya dari katalog ini."
        actions={canEdit && (
          <>
            <Button onClick={() => setImporting(true)}><FileUp />Impor CSV</Button>
            <Button variant="primary" onClick={() => setEditing("new")}><Plus />Tambah produk</Button>
          </>
        )}
      />
      <div className="border-b">
        <FilterTabs label="Status produk" value={status} onChange={setStatus} options={[{ value: "active", label: "Aktif", count: matching.filter((product) => product.status === "active").length }, { value: "archived", label: "Diarsipkan", count: matching.filter((product) => product.status === "archived").length }]} />
      </div>
      <Toolbar>
        <SearchInput value={search} onChange={setSearch} label="Cari nama, SKU, warna" className="min-w-0 flex-1 max-sm:basis-full sm:max-w-xs" />
        <Select aria-label="Kategori" value={category} onChange={(event) => setCategory(event.target.value)} wrapperClassName="max-sm:flex-1 sm:w-44"><option value="">Semua kategori</option>{categories.map((name) => <option key={name}>{name}</option>)}</Select>
        <Button onClick={exportCsv} disabled={!visible.length} className="sm:ml-auto"><Download />Ekspor</Button>
      </Toolbar>
      <DataTable
        key={`${status}-${term}-${category}`} label="Produk" rows={visible} columns={columns} rowKey={(product) => product.id}
        onOpen={(product) => setSelectedId(product.id)}
        mobile={(product) => (
          <span className="flex items-center gap-3">
            <ProductThumb kind={product.kind} hex={product.variants[0]!.hex} photo={product.photo} name={product.name} className="size-14" />
            <span className="min-w-0 flex-1 text-sm"><span className="block font-medium">{product.name}</span><span className="block text-body tnum">{priceRange(product)}</span><span className="mt-1.5 block"><Swatches product={product} /></span></span>
            <span className="text-right text-sm"><span className="block font-semibold tnum">{totalStock(product)}</span><span className="text-xs text-muted">tersedia</span></span>
          </span>
        )}
        empty={<EmptyState icon={Shirt} title={term || category ? "Tidak ada produk yang cocok" : status === "archived" ? "Tidak ada produk yang diarsipkan" : "Katalog masih kosong"} action={canEdit && !term && status === "active" && <Button variant="primary" onClick={() => setEditing("new")}>Tambah produk</Button>}>{status === "archived" ? "Produk yang diarsipkan tidak ditawarkan AI, tetapi tetap ada di pesanan lama." : "Tambahkan produk satu per satu atau impor dari CSV."}</EmptyState>}
      />
      {selected && !editing && <ProductDetail product={selected} canEdit={canEdit} onEdit={() => setEditing(selected)} onClose={() => setSelectedId("")} />}
      {editing && <ProductForm product={editing === "new" ? undefined : editing} categories={categories} onClose={() => setEditing(null)} />}
      {importing && <ImportDialog products={products} onClose={() => setImporting(false)} />}
    </>
  );
}

function Swatches({ product }: { product: Product }) {
  const colors = [...new Map(product.variants.map((variant) => [variant.color, variant.hex]))];
  return (
    <span className="flex items-center gap-2">
      <span className="flex -space-x-1" aria-hidden>{colors.slice(0, 5).map(([name, hex]) => <span key={name} title={name} className="size-4 rounded-full border-2 border-white shadow-[0_0_0_1px_var(--color-line-strong)]" style={{ background: hex }} />)}</span>
      <span className="text-xs text-muted">{product.variants.length} varian</span>
    </span>
  );
}

function StockHealth({ product }: { product: Product }) {
  const levels = product.variants.map(stockLevel);
  const out = levels.filter((level) => level === "out").length;
  const low = levels.filter((level) => level === "low").length;
  if (out) return <Badge tone="danger">{out} varian habis</Badge>;
  if (low) return <Badge tone="warning">{low} varian menipis</Badge>;
  return <Badge tone="success">Aman</Badge>;
}

function ProductDetail({ product, canEdit, onEdit, onClose }: { product: Product; canEdit: boolean; onEdit: () => void; onClose: () => void }) {
  const archived = product.status === "archived";
  const setStatus = useCommand("product.status", { success: archived ? `${product.name} aktif kembali` : `${product.name} diarsipkan`, onSuccess: onClose });
  return (
    <Sheet open onOpenChange={(open) => !open && onClose()} title={product.name} description={product.category}
      footer={canEdit && (
        <>
          <Menu align="start" trigger={<IconButton label="Tindakan lain" variant="outline" className="mr-auto max-sm:!flex-none"><Ellipsis /></IconButton>}>
            <MenuItem danger={!archived} onSelect={() => setStatus.mutate({ id: product.id, status: archived ? "active" : "archived" })}>{archived ? <><RotateCcw />Aktifkan kembali</> : <><Archive />Arsipkan produk</>}</MenuItem>
          </Menu>
          <Button variant="primary" onClick={onEdit}><Pencil />Ubah produk</Button>
        </>
      )}>
      <div className="flex gap-5 p-5">
        <ProductThumb kind={product.kind} hex={product.variants[0]!.hex} photo={product.photo} name={product.name} className="size-24" />
        <div className="min-w-0 text-sm"><p className="text-lg font-semibold tnum">{priceRange(product)}</p>{promoActive(product) && <p className="text-success-ink">Promo {product.promo!.percent}% sampai {dateShort(product.promo!.until)}</p>}<p className="mt-2 text-body">{product.description || "Belum ada deskripsi. AI menjawab lebih baik bila bahan dan ukuran dijelaskan."}</p></div>
      </div>
      <table className="w-full border-t text-sm">
        <thead><tr className="border-b bg-canvas text-left text-body"><th scope="col" className="py-2 pl-5 font-medium">Varian</th><th scope="col" className="px-2 py-2 text-right font-medium">Harga</th><th scope="col" className="py-2 pr-5 text-right font-medium">Tersedia</th></tr></thead>
        <tbody>{product.variants.map((variant) => (
          <tr key={variant.id} className="border-b"><td className="py-3 pl-5"><span className="flex items-center gap-2.5"><span aria-hidden className="size-4 shrink-0 rounded-full shadow-[0_0_0_1px_var(--color-line-strong)]" style={{ background: variant.hex }} /><span>{variantLabel(variant)}<span className="block text-xs text-muted">{variant.sku}</span></span></span></td><td className="px-2 text-right tnum">{rupiah(sellPrice(product, variant))}</td><td className="pr-5 text-right"><span className="font-medium tnum">{available(variant)}</span>{variant.reserved > 0 && <span className="block text-xs text-muted tnum">{variant.reserved} ditahan</span>}</td></tr>
        ))}</tbody>
      </table>
    </Sheet>
  );
}
