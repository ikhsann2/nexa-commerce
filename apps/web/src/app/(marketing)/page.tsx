import type { Metadata } from "next";
import Link from "next/link";
import { CallToAction, Comparison, FaqList, PlanTable, PROOFS, Split } from "@/components/marketing/sections";
import { container } from "@/components/marketing/container";
import { TrailDemo } from "@/components/marketing/trail-demo";
import { ButtonLink } from "@/components/ui/button";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { alternates: { canonical: "/" } };

const STEPS = [
  ["Isi katalog", "Tambahkan produk atau impor dari CSV. Harga dan stok di sini menjadi satu-satunya sumber jawaban AI."],
  ["Tentukan batas", "Pilih gaya bahasa, batas diskon, dan kapan percakapan harus diserahkan ke petugas."],
  ["Coba di simulator", "Kirim pesan seolah Anda pembeli. Lihat data apa yang dibaca AI sebelum menjawab."],
  ["Nyalakan bertahap", "Mulai dari Mode Saran. Pindah ke Mode Otomatis setelah Anda yakin dengan jawabannya."],
];

const INTEGRATIONS = [
  ["WhatsApp Business", "Chat", "Versi pertama"],
  ["Midtrans", "Pembayaran", "Versi pertama"],
  ["Instagram", "Chat", "Versi 1.0"],
  ["Chat website", "Chat", "Versi 1.0"],
  ["Jasa pengiriman", "Ongkir dan resi", "Versi 1.0"],
  ["Marketplace", "Stok", "Versi 2.0"],
];

const heading = "max-w-xl text-3xl font-semibold tracking-tight";

export default function LandingPage() {
  return (
    <>
      <section className={cn(container, "grid items-end gap-x-16 gap-y-7 pt-12 pb-10 sm:pt-20 sm:pb-14 md:grid-cols-[1.35fr_1fr]")}>
        <h1 className="text-[2.5rem] leading-[1.05] font-semibold tracking-[-0.035em] sm:text-5xl">Dari chat pertama sampai pesanan selesai.</h1>
        <div>
          <p className="text-lg text-body">Nexa membalas pembeli, membuat pesanannya, dan memastikan uangnya masuk. Harga dan stok diambil dari toko Anda, tidak pernah ditebak.</p>
          <div className="mt-6 flex flex-wrap gap-3"><ButtonLink href="/register" variant="primary" size="lg">Coba demo</ButtonLink><ButtonLink href="/features" size="lg">Lihat fitur</ButtonLink></div>
        </div>
      </section>
      <TrailDemo />

      <section className={cn(container, "py-16 sm:py-24")}>
        <p className="max-w-3xl text-2xl leading-snug font-medium tracking-tight text-balance sm:text-3xl sm:leading-snug">Aplikasi chat tidak tahu stok Anda. Catatan stok tidak tahu siapa yang sudah bayar. Selama ini, Andalah yang menghubungkan keduanya, satu salinan demi satu salinan.</p>
        <p className="mt-6 max-w-2xl text-lg text-body">Nexa menyatukan percakapan, pesanan, stok, dan pembayaran di satu tempat, lalu mengerjakan bagian yang berulang. Keputusan penting tetap di tangan Anda.</p>
      </section>

      <section className={cn(container, "pb-10")}>
        <h2 className={cn(heading, "pb-10")}>AI yang tahu batasnya</h2>
        <Split title="Harga salah tidak akan terkirim" proof={PROOFS.price}><p>Sebelum balasan dikirim, setiap angka dicocokkan dengan katalog. Kalau berbeda, balasannya ditahan dan ditulis ulang.</p></Split>
        <Split flip title="Barang terakhir hanya untuk satu pembeli" proof={PROOFS.stock}><p>Stok ditahan pada detik pelanggan setuju. Pembeli berikutnya langsung diberi tahu dan ditawari pilihan yang masih ada.</p></Split>
        <Split title="Foto bukti transfer bukan tanda lunas" proof={PROOFS.payment}><p>Pesanan lunas setelah payment gateway mengonfirmasi, atau setelah petugas mengecek mutasi rekening. Foto hanya jadi lampiran.</p></Split>
        <Split flip title="Keluhan langsung ke manusia" proof={PROOFS.handoff}><p>AI berhenti saat pelanggan kecewa, meminta refund, atau ingin bicara dengan orang. Petugas menerima seluruh riwayatnya.</p></Split>
      </section>

      <section className="bg-canvas py-16 sm:py-24">
        <div className={container}>
          <h2 className={heading}>Mulai pelan-pelan, tanpa mengganti cara kerja sekaligus</h2>
          <ol className="mt-12 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map(([title, text], index) => (
              <li key={title} className="relative">
                <span aria-hidden className="flex items-center"><span className="grid size-8 place-items-center rounded-full bg-navy text-sm font-semibold text-white tnum">{index + 1}</span>{index < STEPS.length - 1 && <span className="ml-3 h-0.5 flex-1 bg-line-strong max-lg:hidden" />}</span>
                <h3 className="mt-5 font-semibold">{title}</h3>
                <p className="mt-1.5 text-sm text-body">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className={cn(container, "grid gap-x-16 gap-y-10 py-16 sm:py-24 lg:grid-cols-[1fr_1.7fr]")}>
        <div><h2 className={heading}>Yang berubah dalam sehari</h2><p className="mt-4 text-body">Bukan tentang mengganti admin. Admin berhenti menyalin dan mulai menangani hal yang memang perlu manusia.</p></div>
        <Comparison />
      </section>

      <section className="border-t">
        <div className={cn(container, "grid gap-x-16 gap-y-8 py-16 sm:py-24 lg:grid-cols-[1fr_1.7fr]")}>
          <div><h2 className={heading}>Hanya lewat jalur resmi</h2><p className="mt-4 text-body">Tidak ada pemindaian QR WhatsApp dan tidak ada pengambilan data diam-diam. Semua koneksi masih direncanakan, dengan urutan seperti ini.</p></div>
          <ul className="divide-y border-y">{INTEGRATIONS.map(([name, use, stage]) => <li key={name} className="grid grid-cols-[1.3fr_1fr_6.5rem] items-baseline gap-4 py-4"><span className="font-medium">{name}</span><span className="text-sm text-muted">{use}</span><span className="text-right text-sm">{stage}</span></li>)}</ul>
        </div>
      </section>

      <section className="border-t">
        <div className={cn(container, "py-16 sm:py-24")}>
          <h2 className={heading}>Harga per toko, bukan per pesanan</h2>
          <p className="mt-4 mb-10 max-w-2xl text-body">Harga ini masih rencana dan dapat berubah setelah diuji bersama toko pilot. <Link href="/pricing" className="text-brand-strong underline underline-offset-4">Baca rincian biayanya</Link>.</p>
          <PlanTable />
        </div>
      </section>

      <section className={cn(container, "grid gap-x-16 gap-y-8 pb-16 sm:pb-24 lg:grid-cols-[1fr_1.7fr]")}>
        <h2 className={heading}>Yang sering ditanyakan</h2>
        <FaqList />
      </section>
      <CallToAction />
    </>
  );
}
