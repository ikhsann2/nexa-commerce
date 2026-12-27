import { describe, expect, it } from "vitest";
import { parseImport } from "@/features/products/import-rows";
import { parseCsv, toCsv } from "./csv";

describe("CSV", () => {
  it("bolak-balik tanpa kehilangan tanda kutip, koma, dan baris baru", () => {
    const rows = [["Gamis \"A\", panjang", "baris\nbaru"], ["b", "c"]];
    expect(parseCsv(toCsv(["x", "y"], rows)).slice(1)).toEqual(rows);
  });
  it("membaca pemisah titik koma dari Excel Indonesia", () => expect(parseCsv("\uFEFFnama;harga\r\nA;1.000")).toEqual([["nama", "harga"], ["A", "1.000"]]));
  it("menetralkan rumus spreadsheet", () => expect(toCsv(["a"], [["=HYPERLINK(1)"], [-5]])).toBe("a\r\n'=HYPERLINK(1)\r\n-5"));
});

describe("impor produk (FR-PRD-04)", () => {
  it("memisahkan baris salah beserta nomornya", () => {
    const { rows, errors } = parseImport([["nama", "sku", "harga", "stok"], ["A", "a-1", "Rp 65.000", "3"], ["", "B-1", "1000", "1"], ["C", "A-1", "1000", "1"], ["D", "D-1", "gratis", "1"], ["E", "E-1", "1000", "1,5"]]);
    expect(rows).toEqual([expect.objectContaining({ sku: "A-1", price: 65000, stock: 3 })]);
    expect(errors.map((error) => error.line)).toEqual([3, 4, 5, 6]);
  });
  it("menyebut kolom yang hilang", () => expect(parseImport([["nama"]]).errors[0]!.message).toContain("sku, harga"));
});
