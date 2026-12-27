import type { Metadata } from "next";
import { LegalPage } from "@/components/marketing/legal-page";

export const metadata: Metadata = { title: "Syarat layanan", alternates: { canonical: "/terms" } };

export default function TermsPage() {
  return (
    <LegalPage
      title="Syarat layanan"
      intro="Hal yang perlu diketahui sebelum memakai Nexa Commerce."
      sections={[
        ["Demo", ["Demo disediakan untuk mencoba antarmuka. Tidak ada pesanan, pembayaran, atau pesan yang benar-benar diproses. Jangan memasukkan data pelanggan asli atau kunci rahasia."]],
        ["Tanggung jawab toko", ["Toko bertanggung jawab atas kebenaran harga, stok, dan deskripsi di katalog, serta atas izin promosi dari pelanggannya.", "Toko wajib mematuhi ketentuan WhatsApp, payment gateway, dan peraturan yang berlaku di Indonesia."]],
        ["Batas AI", ["AI dapat keliru memahami maksud pelanggan. Karena itu pengembalian dana, diskon besar, dan penghapusan data selalu menunggu keputusan manusia."]],
        ["Dana", ["Nexa tidak menerima, menyimpan, atau meneruskan dana pembeli. Pembayaran berlangsung antara pembeli, toko, dan payment gateway pilihan toko."]],
      ]}
    />
  );
}
