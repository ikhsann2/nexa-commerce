import type { Metadata } from "next";
import { CallToAction, FAQ, FaqList, PageIntro, PlanTable } from "@/components/marketing/sections";
import { container } from "@/components/marketing/container";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "Harga", description: "Rencana harga langganan Nexa Commerce dan biaya lain yang perlu diperhitungkan.", alternates: { canonical: "/pricing" } };

const COSTS = [
  ["Langganan Nexa", "Nexa", "Tetap setiap bulan, sesuai paket"],
  ["Pesan WhatsApp", "Meta", "Per pesan, setelah 1.000 balasan gratis per nomor setiap bulan"],
  ["Transaksi pembayaran", "Payment gateway", "Per transaksi, sesuai cara bayar yang dipilih pembeli"],
  ["Ongkos kirim", "Kurir", "Dibayar pembeli sesuai tarif toko"],
];

export default function PricingPage() {
  return (
    <>
      <PageIntro title="Harga yang bisa dihitung sejak awal">Angka di bawah masih rencana. Harga akhir ditetapkan setelah diuji bersama toko pilot, dan demo selalu bisa dicoba gratis.</PageIntro>
      <div className={cn(container, "pb-16 sm:pb-24")}><PlanTable /></div>
      <section className="bg-canvas py-16 sm:py-20">
        <div className={cn(container, "grid gap-x-16 gap-y-8 lg:grid-cols-[1fr_1.7fr]")}>
          <div><h2 className="text-3xl font-semibold tracking-tight">Biaya selain langganan</h2><p className="mt-4 text-body">Kami menuliskannya di sini supaya tidak ada kejutan. Nexa tidak mengambil bagian dari biaya pihak lain.</p></div>
          <ul className="divide-y border-y">{COSTS.map(([name, to, text]) => <li key={name} className="grid gap-x-6 gap-y-1 py-4 sm:grid-cols-[1fr_1.6fr]"><span className="font-medium">{name}<span className="block text-sm font-normal text-muted">Dibayar ke {to}</span></span><span className="text-body">{text}</span></li>)}</ul>
        </div>
      </section>
      <section className={cn(container, "grid gap-x-16 gap-y-8 py-16 sm:py-24 lg:grid-cols-[1fr_1.7fr]")}><h2 className="text-3xl font-semibold tracking-tight">Pertanyaan soal biaya</h2><FaqList items={[FAQ[3]!, FAQ[2]!, ["Bagaimana kalau kuota percakapan habis?", "AI berhenti membalas otomatis dan Anda diberi tahu lebih dulu. Inbox tetap bisa dipakai petugas seperti biasa."], ["Bisakah berhenti kapan saja?", "Rencananya bisa, tanpa kontrak tahunan. Data toko dapat diunduh sebelum akun ditutup."]]} /></section>
      <CallToAction />
    </>
  );
}
