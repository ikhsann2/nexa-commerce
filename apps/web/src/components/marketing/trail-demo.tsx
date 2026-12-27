"use client";

import { Check, LockKeyhole, PackageCheck, Truck } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { ProductThumb } from "@/components/ui/display";
import { TRAIL } from "@/domain/orders";
import { cn } from "@/lib/cn";

type Line = { from: "customer" | "ai" | "system"; text: string };

const SCENES: { caption: string; chat: Line[]; panel: ReactNode }[] = [
  {
    caption: "Pelanggan bertanya. AI membuka katalog dulu, baru menjawab.",
    chat: [
      { from: "customer", text: "Kak, Gamis Aira yang navy ukuran L masih ada?" },
      { from: "ai", text: "Masih ada, Kak. Harganya Rp289.000. Mau berapa potong, dan dikirim ke kota mana?" },
    ],
    panel: <Ticket title="Katalog toko" rows={[["Harga", "Rp289.000"], ["Stok fisik", "9"], ["Bisa dijual", "8"]]} note="Satu disimpan sebagai stok pengaman" />,
  },
  {
    caption: "Pelanggan setuju. Barangnya langsung ditahan supaya tidak terjual ke orang lain.",
    chat: [
      { from: "customer", text: "Mau 2, kirim ke Bandung" },
      { from: "ai", text: "Totalnya Rp588.000 termasuk ongkir Rp10.000. Balas \"setuju\" kalau sudah sesuai." },
      { from: "customer", text: "Setuju" },
    ],
    panel: <Ticket title="Pesanan NX-2214" rows={[["Gamis Aira Navy L", "2 potong"], ["Ditahan", "2"], ["Sisa bisa dijual", "6"]]} note="Ditahan 24 jam sambil menunggu bayar" icon={LockKeyhole} />,
  },
  {
    caption: "Uang dicek ke payment gateway, bukan ke foto bukti transfer.",
    chat: [
      { from: "ai", text: "Ini tautan pembayarannya ya, Kak. Berlaku sampai besok." },
      { from: "system", text: "Pembayaran Rp588.000 diterima" },
    ],
    panel: <Ticket title="Pemeriksaan pembayaran" rows={[["Pengirim pemberitahuan", "Asli"], ["Jumlah", "Sesuai"], ["Status di gateway", "Lunas"]]} note="Pemberitahuan yang datang dua kali tetap dihitung sekali" icon={Check} />,
  },
  {
    caption: "Gudang melihat daftar yang sudah lunas. Begitu resi diisi, pelanggan dikabari.",
    chat: [
      { from: "customer", text: "Kak, pesanan saya sudah dikirim?" },
      { from: "ai", text: "Sudah, Kak. Dikirim siang ini, nomor resinya DEMO482201." },
    ],
    panel: <Ticket title="Daftar kemas" rows={[["2 x Gamis Aira", "Navy, L"], ["Tujuan", "Antapani, Bandung"], ["Resi", "DEMO482201"]]} note="Stok fisik berkurang saat resi disimpan" icon={Truck} />,
  },
  {
    caption: "Pesanan selesai. Setiap langkahnya bisa ditelusuri kembali.",
    chat: [
      { from: "customer", text: "Sudah sampai kak, bahannya bagus" },
      { from: "ai", text: "Terima kasih kabarnya, Kak Nadia. Semoga nyaman dipakai." },
    ],
    panel: <Ticket title="Pesanan NX-2214" rows={[["Total", "Rp588.000"], ["Status", "Selesai"], ["Disalin manual", "0 kali"]]} note="Pelaku dan waktu tiap perubahan tercatat" icon={PackageCheck} />,
  },
];

function Ticket({ title, rows, note, icon: Icon }: { title: string; rows: [string, string][]; note: string; icon?: typeof Check }) {
  return (
    <div className="w-full max-w-sm bg-white text-ink">
      <div className="flex items-center gap-3 px-5 pt-5">
        {Icon ? <span className="grid size-11 place-items-center rounded-full bg-brand-soft text-brand-strong"><Icon className="size-5" strokeWidth={1.75} aria-hidden /></span> : <ProductThumb kind="gamis" hex="#26345c" name="Gamis Aira" />}
        <p className="font-semibold">{title}</p>
      </div>
      <dl className="mt-4 px-5">{rows.map(([label, value]) => <div key={label} className="flex justify-between gap-4 border-t py-2.5 text-sm"><dt className="text-muted">{label}</dt><dd className="text-right font-medium tnum">{value}</dd></div>)}</dl>
      <p className="border-t border-dashed border-line-strong px-5 py-3 text-sm text-body">{note}</p>
    </div>
  );
}

/** Demo utama di beranda. Jejak pesanan menjadi kendalinya: pilih perhentian, lihat apa yang terjadi. */
export function TrailDemo() {
  const [step, setStep] = useState(0);
  const scene = SCENES[step]!;
  return (
    <section aria-label="Perjalanan satu pesanan" className="overflow-hidden bg-navy text-white">
      <div className="mx-auto max-w-6xl px-5 pt-8 pb-8 sm:px-8 sm:pt-10">
        <div role="group" aria-label="Pilih tahap" className="flex">
          {TRAIL.map((stop, index) => {
            const done = index <= step;
            return (
              <button key={stop} type="button" aria-pressed={index === step} onClick={() => setStep(index)} className="group relative flex min-w-0 flex-1 flex-col items-center pt-2 pb-2 outline-offset-0 focus-visible:outline-brand-light">
                {index > 0 && <span aria-hidden className={cn("absolute top-[15px] right-1/2 left-[-50%] mx-3 h-0.5 transition-colors duration-300", done ? "bg-brand-light" : "bg-navy-line")} />}
                <span aria-hidden className={cn("relative size-4 rounded-full border-2 transition-all duration-300", index === step ? "scale-125 border-white bg-brand" : done ? "border-brand-light bg-brand-light" : "border-control bg-navy group-hover:border-white")} />
                <span className={cn("mt-2.5 text-sm sm:text-base", index === step ? "font-semibold text-white" : "text-line-strong group-hover:text-white")}>{stop}</span>
              </button>
            );
          })}
        </div>

        <div className="mt-6 grid gap-x-14 gap-y-6 md:mt-9 md:min-h-76 md:grid-cols-[1.15fr_1fr]">
          <div key={`chat-${step}`} className="flex animate-fade flex-col justify-center gap-3">
            {scene.chat.map((line) => line.from === "system" ? (
              <p key={line.text} className="flex items-center gap-2 text-sm text-brand-light"><Check className="size-4" aria-hidden />{line.text}</p>
            ) : (
              <p key={line.text} className={cn("max-w-[88%] rounded-panel px-4 py-3 text-[0.9375rem] leading-relaxed", line.from === "customer" ? "self-start rounded-tl-none bg-navy-soft" : "self-end rounded-tr-none bg-brand")}>
                <span className="sr-only">{line.from === "customer" ? "Pelanggan: " : "AI: "}</span>{line.text}
              </p>
            ))}
          </div>
          <div key={`panel-${step}`} className="flex animate-fade items-center md:justify-end">{scene.panel}</div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-navy-line pt-5 md:mt-8">
          <p aria-live="polite" className="min-h-12 max-w-xl flex-1 basis-64 text-line-strong sm:min-h-6">{scene.caption}</p>
          <Button variant="inverse" onClick={() => setStep((step + 1) % SCENES.length)}>{step === SCENES.length - 1 ? "Ulangi dari awal" : `Lanjut ke ${TRAIL[step + 1]!.toLowerCase()}`}</Button>
        </div>
      </div>
    </section>
  );
}
