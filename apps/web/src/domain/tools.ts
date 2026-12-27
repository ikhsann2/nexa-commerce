/** Tool yang boleh dipanggil AI (lihat dokumen arsitektur, bagian 4). Tidak ada tool untuk uang, harga, atau stok. */
export const TOOL_LABEL: Record<string, { name: string; hint: string; write?: boolean }> = {
  search_products: { name: "Mencari produk", hint: "Membaca katalog aktif" },
  get_variant_stock: { name: "Mengecek stok", hint: "Membaca stok tersedia per varian" },
  get_customer_context: { name: "Membaca riwayat pelanggan", hint: "Hanya pelanggan pada percakapan itu" },
  quote_shipping: { name: "Menghitung ongkir", hint: "Dari tabel zona toko" },
  get_payment_status: { name: "Mengecek pembayaran", hint: "Tidak dapat mengubah status" },
  create_draft_order: { name: "Membuat draf pesanan", hint: "Belum menahan stok", write: true },
  submit_customer_confirmation: { name: "Meneruskan persetujuan pelanggan", hint: "Menahan stok setelah pelanggan setuju", write: true },
  apply_discount: { name: "Memberi diskon", hint: "Di atas batas selalu perlu persetujuan", write: true },
  request_handoff: { name: "Memanggil petugas", hint: "AI berhenti membalas", write: true },
};
