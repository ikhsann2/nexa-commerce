import { Ban, Check, Hand, Image as ImageIcon, Lock, Plus } from "lucide-react";
import type { ReactNode } from "react";
import { ButtonLink } from "@/components/ui/button";
import { PLANS } from "@/domain/plans";
import { cn } from "@/lib/cn";
import { number, rupiah } from "@/lib/format";
import { container } from "./container";

function Chat({ side, children }: { side: "in" | "out"; children: ReactNode }) {
  return <p className={cn("max-w-[85%] rounded-panel px-3.5 py-2.5 text-sm", side === "in" ? "self-start rounded-tl-none border bg-white" : "self-end rounded-tr-none bg-brand-soft")}>{children}</p>;
}

/** Potongan antarmuka kecil yang memperlihatkan aturan, bukan ilustrasi hiasan. */
export const PROOFS: Record<"price" | "stock" | "payment" | "handoff", ReactNode> = {
  price: (
    <div className="flex flex-col gap-3">
      <Chat side="in">Mukena Safiya berapa, Kak?</Chat>
      <div className="self-end rounded-control border border-danger/40 bg-white px-3.5 py-2.5 text-sm">
        <p className="text-muted line-through">Harganya Rp300.000, Kak.</p>
        <p className="mt-1.5 flex items-center gap-1.5 font-medium text-danger-ink"><Ban className="size-4" aria-hidden />Tidak dikirim. Katalog mencatat Rp345.000</p>
      </div>
      <Chat side="out">Harga Mukena Safiya Rp345.000, Kak. Tersedia Putih dan Lavender.</Chat>
    </div>
  ),
  stock: (
    <div className="text-sm">
      <p className="text-center font-medium">Outer Dira, Hitam. Tersisa 1</p>
      <div className="mt-5 grid grid-cols-2 gap-px bg-line-strong">
        <div className="bg-white p-4"><p className="font-medium">Tiara</p><p className="text-muted">Setuju pukul 20.14.03</p><p className="mt-4 flex items-center gap-1.5 font-medium text-success-ink"><Lock className="size-4" aria-hidden />Barang ditahan</p></div>
        <div className="bg-white p-4"><p className="font-medium">Dewi</p><p className="text-muted">Setuju pukul 20.14.03</p><p className="mt-4 text-body">Dikabari stok habis, ditawari warna Olive</p></div>
      </div>
    </div>
  ),
  payment: (
    <div className="flex flex-col gap-3">
      <div className="flex max-w-[85%] items-center gap-3 self-start rounded-panel rounded-tl-none border bg-white px-3.5 py-3 text-sm"><ImageIcon className="size-8 text-control" strokeWidth={1.25} aria-hidden /><span>Bukti transfer.jpg<span className="block text-muted">Sudah saya transfer ya</span></span></div>
      <Chat side="out">Terima kasih, Kak. Kami cek mutasi rekening dulu, ya.</Chat>
      <dl className="mt-2 border-y bg-white text-sm"><div className="flex justify-between border-b px-3.5 py-2.5"><dt>Status pesanan</dt><dd className="font-medium text-warning-ink">Masih menunggu bayar</dd></div><div className="flex justify-between px-3.5 py-2.5"><dt>Tugas untuk petugas</dt><dd className="font-medium">Cek mutasi Rp452.000</dd></div></dl>
    </div>
  ),
  handoff: (
    <div className="flex flex-col gap-3">
      <Chat side="in">Ukurannya salah, saya mau uangnya kembali</Chat>
      <p className="flex items-center gap-2 border-y border-warning/40 bg-warning-soft px-3.5 py-2.5 text-sm text-warning-ink"><Hand className="size-4 shrink-0" aria-hidden />AI berhenti membalas dan memanggil petugas</p>
      <p className="max-w-[85%] self-end rounded-panel rounded-tr-none bg-navy px-3.5 py-2.5 text-sm text-white">Halo Kak Fitri, saya Sari. Saya bantu sampai selesai, ya.</p>
    </div>
  ),
};

export function Split({ title, children, proof, flip }: { title: string; children: ReactNode; proof: ReactNode; flip?: boolean }) {
  return (
    <div className="grid items-center gap-x-16 gap-y-8 border-t py-12 md:grid-cols-2 md:py-16">
      <div className={cn(flip && "md:order-2")}>
        <h3 className="max-w-md text-2xl font-semibold tracking-tight">{title}</h3>
        <div className="mt-3 max-w-md space-y-3 text-body">{children}</div>
      </div>
      <div className="bg-canvas p-5 sm:p-8">{proof}</div>
    </div>
  );
}

const COMPARE: [string, string, string][] = [
  ["Balasan malam hari", "Menunggu admin bangun", "Dijawab saat itu juga"],
  ["Cek stok", "Buka catatan, tanya gudang", "Dibaca dari stok yang bisa dijual"],
  ["Catat pesanan", "Disalin dari chat", "Terbentuk dari percakapan"],
  ["Cek pembayaran", "Lihat foto, buka mutasi", "Dikonfirmasi payment gateway"],
  ["Diskon besar", "Tergantung siapa yang membalas", "Selalu lewat persetujuan"],
];

export function Comparison() {
  return (
    <table className="w-full text-left text-sm sm:text-base">
      <caption className="sr-only">Perbandingan cara manual dan memakai Nexa</caption>
      <thead><tr className="border-b-2 border-navy"><th scope="col" className="hidden w-1/4 py-3 pr-4 font-normal text-muted sm:table-cell"><span className="sr-only">Pekerjaan</span></th><th scope="col" className="w-1/2 py-3 pr-4 font-medium text-muted sm:w-auto">Dengan tangan</th><th scope="col" className="py-3 font-semibold">Dengan Nexa</th></tr></thead>
      <tbody>{COMPARE.map(([task, before, after]) => <tr key={task} className="border-b align-top"><th scope="row" className="hidden py-4 pr-4 font-medium sm:table-cell">{task}</th><td className="py-4 pr-4 text-muted"><span className="block font-medium text-ink sm:hidden">{task}</span>{before}</td><td className="py-4 max-sm:pt-9">{after}</td></tr>)}</tbody>
    </table>
  );
}

export function PlanTable() {
  return (
    <div className="grid divide-y border-y md:grid-cols-3 md:divide-x md:divide-y-0">
      {PLANS.map((plan) => (
        <div key={plan.id} className="flex flex-col py-8 md:px-7 md:first:pl-0 md:last:pr-0">
          <h3 className="text-lg font-semibold">{plan.name}</h3>
          <p className="mt-1 text-sm text-muted md:min-h-10">{plan.audience}</p>
          <p className="mt-5 text-3xl font-semibold tracking-tight tnum md:text-2xl lg:text-3xl">{rupiah(plan.price)}</p>
          <p className="text-sm text-muted">per toko, per bulan</p>
          <ul className="mt-6 mb-8 space-y-2.5 text-sm">{[`${number(plan.conversations)} percakapan`, `${plan.members} anggota tim`, `${number(plan.products)} produk`, ...plan.extras].map((text) => <li key={text} className="flex gap-2.5"><Check className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />{text}</li>)}</ul>
          <ButtonLink href="/register" variant={plan.id === "tumbuh" ? "primary" : "outline"} className="mt-auto" aria-label={`Coba demo paket ${plan.name}`}>Coba demo</ButtonLink>
        </div>
      ))}
    </div>
  );
}

export const FAQ: [string, string][] = [
  ["Apakah nomor WhatsApp saya aman?", "Nexa dirancang memakai WhatsApp Business Platform resmi dari Meta, bukan pemindaian QR atau aplikasi tiruan. Cara tidak resmi berisiko membuat nomor diblokir, jadi tidak kami pakai."],
  ["Bagaimana kalau AI salah menjawab?", "Mulai dari Mode Saran. AI menulis balasan, petugas memeriksa dan mengirimnya. Harga dan stok selalu dicocokkan dengan katalog, dan petugas bisa mengambil alih kapan saja."],
  ["Uang pembeli masuk ke mana?", "Langsung ke akun payment gateway milik toko Anda. Nexa tidak menampung dana."],
  ["Apakah ada biaya selain langganan?", "Ada. Meta mengenakan biaya pesan WhatsApp setelah kuota gratis bulanan habis, dan payment gateway mengenakan biaya transaksi. Keduanya dibayar langsung ke mereka."],
  ["Bisakah stok sama dengan marketplace?", "Belum otomatis. Pada versi pertama Anda bisa mengatur stok pengaman dan mengimpor CSV. Sinkronisasi marketplace direncanakan lewat program mitra resmi."],
  ["Kapan bisa dipakai sungguhan?", "Saat ini tersedia demo dengan data contoh. Toko pilot dilayani setelah backend, keamanan, dan dokumen pelindungan data selesai."],
];

export function FaqList({ items = FAQ }: { items?: [string, string][] }) {
  return (
    <div className="divide-y border-y">
      {items.map(([question, answer]) => (
        <details key={question} className="group">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-6 rounded-control py-5 font-medium [&::-webkit-details-marker]:hidden">{question}<Plus className="size-5 shrink-0 text-muted transition-transform group-open:rotate-45" aria-hidden /></summary>
          <p className="max-w-2xl pb-6 text-body">{answer}</p>
        </details>
      ))}
    </div>
  );
}

export function CallToAction({ title = "Coba satu pesanan dari awal sampai selesai", text = "Demo berjalan di browser Anda dengan data contoh. Tidak perlu kartu kredit atau nomor WhatsApp." }: { title?: string; text?: string }) {
  return (
    <section className="bg-navy text-white">
      <div className={cn(container, "flex flex-wrap items-end justify-between gap-8 py-14 sm:py-20")}>
        <div className="max-w-xl"><h2 className="text-3xl font-semibold tracking-tight">{title}</h2><p className="mt-3 text-line-strong">{text}</p></div>
        <ButtonLink href="/register" variant="inverse" size="lg">Coba demo</ButtonLink>
      </div>
    </section>
  );
}

export function PageIntro({ title, children }: { title: string; children: ReactNode }) {
  return <div className={cn(container, "pt-14 pb-12 sm:pt-20 sm:pb-16")}><h1 className="max-w-3xl text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h1><p className="mt-5 max-w-2xl text-lg text-body">{children}</p></div>;
}
