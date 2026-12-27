import type { Metadata } from "next";
import { CallToAction, PageIntro, PROOFS, Split } from "@/components/marketing/sections";
import { container } from "@/components/marketing/container";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "Fitur", description: "Inbox, pesanan, stok, pembayaran, dan pusat kendali AI dalam satu tempat.", alternates: { canonical: "/features" } };

const GROUPS: [string, string, [string, string][]][] = [
  ["Berjualan", "Dari pertanyaan sampai pesanan", [
    ["Inbox bersama", "Semua percakapan dalam satu daftar. Yang menunggu petugas selalu di atas."],
    ["Pesanan dari chat", "AI menyusun ringkasan, pelanggan menyetujui, pesanan terbentuk."],
    ["Invoice", "Siap dicetak atau disimpan sebagai PDF."],
    ["Kelompok pelanggan", "Lihat siapa yang setia, baru, atau mulai menjauh."],
  ]],
  ["Menjaga barang dan uang", "Bagian yang tidak boleh salah", [
    ["Stok ditahan", "Jumlah yang bisa dijual dihitung setelah dikurangi pesanan terbuka dan stok pengaman."],
    ["Riwayat stok", "Setiap perubahan punya sumber, waktu, dan pelaku."],
    ["Pembayaran bermasalah", "Dana terlambat atau jumlah kurang masuk ke antrean khusus."],
    ["Daftar kemas", "Gudang hanya melihat pesanan yang sudah lunas."],
  ]],
  ["Mengendalikan AI", "Anda yang menentukan batasnya", [
    ["Dua mode", "Mode Saran untuk memeriksa dulu, Mode Otomatis saat sudah percaya."],
    ["Izin per tindakan", "Tentukan apa yang boleh, perlu persetujuan, atau dilarang."],
    ["Riwayat lengkap", "Buka satu balasan dan lihat data apa yang dibaca."],
    ["Tombol henti", "Satu tombol menghentikan semua balasan AI."],
  ]],
  ["Mengelola tim", "Setiap orang melihat bagiannya", [
    ["Lima peran", "Pemilik, supervisor, admin, layanan pelanggan, dan gudang."],
    ["Persetujuan", "Tidak ada yang bisa menyetujui permintaannya sendiri."],
    ["Laporan", "Penjualan, produk, pelanggan, dan stok, siap diunduh."],
    ["Catatan audit", "Perubahan penting tersimpan dan tidak bisa dihapus dari aplikasi."],
  ]],
];

export default function FeaturesPage() {
  return (
    <>
      <PageIntro title="Satu pesanan, satu tempat, dari chat sampai paket diterima">Demo sudah memperlihatkan semua halaman di bawah ini dengan data contoh. Koneksi ke layanan asli menyusul bersama backend.</PageIntro>
      <div className={cn(container, "pb-8")}>
        {GROUPS.map(([title, intro, items]) => (
          <section key={title} className="grid gap-x-16 gap-y-7 border-t py-12 lg:grid-cols-[1fr_2.2fr]">
            <div><h2 className="text-2xl font-semibold tracking-tight">{title}</h2><p className="mt-1 text-muted">{intro}</p></div>
            <dl className="grid gap-x-10 gap-y-8 sm:grid-cols-2">{items.map(([name, text]) => <div key={name}><dt className="font-semibold">{name}</dt><dd className="mt-1 text-body">{text}</dd></div>)}</dl>
          </section>
        ))}
        <Split title="Petugas masuk tanpa membuat pelanggan mengulang cerita" proof={PROOFS.handoff}><p>Riwayat chat, pesanan, dan catatan pelanggan tampil di layar yang sama. Setelah selesai, percakapan bisa dikembalikan ke AI.</p></Split>
      </div>
      <CallToAction />
    </>
  );
}
