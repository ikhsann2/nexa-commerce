import type { Metadata } from "next";
import { CallToAction, PageIntro } from "@/components/marketing/sections";
import { container } from "@/components/marketing/container";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "Tentang", description: "Alasan Nexa Commerce dibuat dan prinsip yang kami pegang.", alternates: { canonical: "/about" } };

const PRINCIPLES = [
  ["Kepercayaan lebih penting daripada kecerdasan", "AI yang pandai bicara tetapi salah harga merugikan toko. Karena itu angka selalu datang dari data, dan tindakan selalu melewati izin."],
  ["Manusia memegang keputusan yang mahal", "Refund, diskon besar, pesan massal, dan penghapusan data menunggu persetujuan. Tidak ada pengecualian untuk AI."],
  ["Semua bisa ditelusuri", "Pemilik toko berhak tahu apa yang dilakukan AI atas nama tokonya, kapan, dan dengan data apa."],
  ["Hanya jalur resmi", "Kami memilih integrasi resmi walau lebih lambat, karena nomor dan reputasi toko terlalu berharga untuk dipertaruhkan."],
];

const STATUS = [
  ["Selesai", "Dokumen kebutuhan produk, rekomendasi arsitektur, dan antarmuka lengkap dengan data contoh."],
  ["Berikutnya", "Spesifikasi teknis, database, dan backend untuk pesanan, stok, serta pembayaran."],
  ["Setelah itu", "Sales Agent, koneksi WhatsApp, lalu uji coba bersama beberapa toko."],
];

export default function AboutPage() {
  return (
    <>
      <PageIntro title="Toko kecil juga pantas punya operasional yang rapi">Nexa dibuat untuk penjual di Indonesia yang melayani pembeli lewat chat dan mengurus sisanya dengan tangan.</PageIntro>
      <section className={cn(container, "grid gap-x-16 gap-y-8 border-t py-14 sm:py-20 lg:grid-cols-[1fr_1.7fr]")}>
        <h2 className="text-3xl font-semibold tracking-tight">Yang kami pegang</h2>
        <dl className="divide-y border-y">{PRINCIPLES.map(([title, text]) => <div key={title} className="py-6"><dt className="text-lg font-semibold tracking-tight">{title}</dt><dd className="mt-1.5 max-w-2xl text-body">{text}</dd></div>)}</dl>
      </section>
      <section className="bg-canvas py-14 sm:py-20">
        <div className={cn(container, "grid gap-x-16 gap-y-8 lg:grid-cols-[1fr_1.7fr]")}>
          <div><h2 className="text-3xl font-semibold tracking-tight">Sampai mana sekarang</h2><p className="mt-4 text-body">Nexa belum melayani toko sungguhan. Kami lebih suka mengatakannya terus terang.</p></div>
          <ol>{STATUS.map(([title, text], index) => <li key={title} className="relative flex gap-5 pb-8 last:pb-0">{index < STATUS.length - 1 && <span aria-hidden className="absolute top-6 bottom-0 left-[0.4375rem] w-0.5 bg-line-strong" />}<span aria-hidden className={cn("mt-1 size-4 shrink-0 rounded-full border-2", index === 0 ? "border-navy bg-navy" : "border-line-strong bg-white")} /><div><h3 className="font-semibold">{title}</h3><p className="mt-1 text-body">{text}</p></div></li>)}</ol>
        </div>
      </section>
      <CallToAction />
    </>
  );
}
