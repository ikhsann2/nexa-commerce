import type { Metadata } from "next";
import { LegalPage } from "@/components/marketing/legal-page";

export const metadata: Metadata = { title: "Kebijakan privasi", alternates: { canonical: "/privacy" } };

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Kebijakan privasi"
      intro="Penjelasan tentang data yang dipakai Nexa, tujuannya, dan pilihan yang Anda miliki."
      sections={[
        ["Selama masa demo", ["Data yang Anda ketik di demo tersimpan di browser Anda sendiri dan tidak dikirim ke server Nexa. Pilih \"Kembalikan data awal\" di menu Data demo untuk menghapusnya, atau hapus data situs dari browser.", "Situs ini tidak memasang pelacak iklan atau analitik."]],
        ["Setelah layanan berjalan", ["Toko berperan sebagai pengendali data pelanggannya, dan Nexa memproses data itu atas perintah toko. Pembagian peran ini akan dituangkan dalam perjanjian pemrosesan data.", "Data yang diproses meliputi nama, nomor telepon, alamat kirim, isi percakapan, dan riwayat pesanan. Tujuannya melayani pesanan, dan promosi hanya untuk pelanggan yang memberi izin."]],
        ["Pemakaian AI", ["Isi percakapan yang diperlukan untuk menjawab akan dikirim ke penyedia model bahasa. Jumlahnya dibatasi, dan nama penyedia serta lokasinya akan dicantumkan di sini sebelum layanan dibuka."]],
        ["Hak pelanggan", ["Pelanggan toko dapat meminta salinan, perbaikan, atau penghapusan datanya. Aplikasi menyediakan alat bagi toko untuk memenuhinya."]],
      ]}
    />
  );
}
