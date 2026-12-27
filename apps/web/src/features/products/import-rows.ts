import type { ImportRow } from "@/services/contracts";

export const IMPORT_COLUMNS = ["nama", "kategori", "sku", "warna", "ukuran", "harga", "stok"] as const;

export interface ParsedImport {
  rows: ImportRow[];
  errors: { line: number; message: string }[];
}

/** Memeriksa setiap baris CSV. Baris yang salah dilaporkan dan tidak ikut diimpor. */
export function parseImport(table: string[][]): ParsedImport {
  const header = (table[0] ?? []).map((cell) => cell.trim().toLowerCase());
  const missing = (["nama", "sku", "harga"] as const).filter((name) => !header.includes(name));
  if (missing.length) return { rows: [], errors: [{ line: 1, message: `Kolom ${missing.join(", ")} tidak ditemukan. Unduh contoh berkas untuk melihat susunannya.` }] };

  const rows: ImportRow[] = [];
  const errors: ParsedImport["errors"] = [];
  const seen = new Set<string>();
  table.slice(1).forEach((cells, index) => {
    const line = index + 2;
    const value = (name: (typeof IMPORT_COLUMNS)[number]) => cells[header.indexOf(name)]?.trim() ?? "";
    const price = value("harga").replace(/^rp\s*/i, "").replaceAll(".", "");
    const stock = value("stok") || "0";
    const sku = value("sku").toUpperCase();
    const problem = !value("nama") ? "Nama produk kosong."
      : !/^[A-Z0-9-]{2,}$/.test(sku) ? "SKU kosong atau memuat karakter yang tidak didukung."
      : seen.has(sku) ? `SKU ${sku} muncul lebih dari sekali.`
      : !/^\d+$/.test(price) || Number(price) < 500 ? `Harga "${value("harga")}" tidak valid.`
      : !/^\d+$/.test(stock) ? `Stok "${stock}" harus angka bulat.`
      : null;
    if (problem) return void errors.push({ line, message: problem });
    seen.add(sku);
    rows.push({ name: value("nama"), category: value("kategori"), sku, color: value("warna"), size: value("ukuran"), price: Number(price), stock: Number(stock) });
  });
  return { rows, errors };
}
