"use client";

import { FileUp } from "lucide-react";
import { useState, type ChangeEvent } from "react";
import { Button } from "@/components/ui/button";
import { Badge, Notice } from "@/components/ui/display";
import { Dialog } from "@/components/ui/overlay";
import type { Product } from "@/domain/types";
import { useCommand } from "@/hooks/use-data";
import { download, parseCsv, toCsv } from "@/lib/csv";
import { rupiah } from "@/lib/format";
import { IMPORT_COLUMNS, parseImport, type ParsedImport } from "./import-rows";

export function ImportDialog({ products, onClose }: { products: Product[]; onClose: () => void }) {
  const [result, setResult] = useState<(ParsedImport & { file: string }) | null>(null);
  const run = useCommand("product.import", { success: ({ created, updated }) => `${created} varian baru, ${updated} harga diperbarui`, onSuccess: onClose });
  const existing = new Set(products.flatMap((product) => product.variants.map((variant) => variant.sku)));

  const pick = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (file.size > 2_000_000) return setResult({ file: file.name, rows: [], errors: [{ line: 0, message: "Ukuran berkas maksimal 2 MB." }] });
    setResult({ file: file.name, ...parseImport(parseCsv(await file.text())) });
  };
  const sample = () => download("contoh-impor.csv", toCsv([...IMPORT_COLUMNS], [["Gamis Contoh", "Gamis", "CTH-NV-M", "Navy", "M", 275000, 12], ["Gamis Contoh", "Gamis", "CTH-NV-L", "Navy", "L", 275000, 8]]));

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()} title="Impor produk dari CSV" description="SKU baru ditambahkan. SKU yang sudah ada hanya diperbarui harganya." className="sm:max-w-2xl"
      footer={<><Button onClick={onClose}>Batal</Button><Button variant="primary" disabled={!result?.rows.length} loading={run.isPending} onClick={() => run.mutate({ rows: result!.rows })}>{result?.rows.length ? `Impor ${result.rows.length} baris` : "Impor"}</Button></>}>
      <label className="flex cursor-pointer flex-col items-center gap-2 rounded-control border border-dashed border-control px-4 py-8 text-center text-sm hover:bg-canvas has-focus-visible:outline-2 has-focus-visible:outline-brand">
        <FileUp className="size-6 text-muted" strokeWidth={1.5} aria-hidden />
        <span className="font-medium">{result?.file ?? "Pilih berkas CSV"}</span>
        <span className="text-muted">Dari Excel, pilih Simpan sebagai lalu CSV</span>
        <input type="file" accept=".csv,text/csv" onChange={pick} className="sr-only" />
      </label>
      {!result && <p className="mt-4 text-sm text-body">Belum punya berkasnya? <button type="button" onClick={sample} className="rounded-control font-medium text-brand-strong underline underline-offset-4">Unduh contoh CSV</button></p>}
      {result && result.errors.length > 0 && (
        <Notice tone="danger" title={`${result.errors.length} baris tidak akan diimpor`} className="mt-4">
          <ul className="mt-1 max-h-32 overflow-y-auto">{result.errors.map((error) => <li key={`${error.line}-${error.message}`}>{error.line > 0 && `Baris ${error.line}: `}{error.message}</li>)}</ul>
        </Notice>
      )}
      {result && result.rows.length > 0 && (
        <div tabIndex={0} role="region" aria-label="Pratinjau impor" className="mt-4 relative max-h-64 overflow-auto border-y">
          <table className="w-full min-w-md text-sm">
            <thead className="sticky top-0 bg-canvas text-left text-body"><tr><th scope="col" className="px-3 py-2 font-medium">Produk</th><th scope="col" className="px-3 py-2 font-medium">SKU</th><th scope="col" className="px-3 py-2 text-right font-medium">Harga</th><th scope="col" className="px-3 py-2 text-right font-medium">Stok</th><th scope="col" className="px-3 py-2 font-medium">Hasil</th></tr></thead>
            <tbody className="divide-y">{result.rows.map((row) => <tr key={row.sku}><td className="px-3 py-2">{row.name}</td><td className="px-3 py-2">{row.sku}</td><td className="px-3 py-2 text-right tnum">{rupiah(row.price)}</td><td className="px-3 py-2 text-right tnum">{existing.has(row.sku) ? "Tetap" : row.stock}</td><td className="px-3 py-2"><Badge tone={existing.has(row.sku) ? "neutral" : "brand"}>{existing.has(row.sku) ? "Harga saja" : "Baru"}</Badge></td></tr>)}</tbody>
          </table>
        </div>
      )}
    </Dialog>
  );
}
