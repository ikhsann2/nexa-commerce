# Nexa Web

Website publik dan dashboard NEXA COMMERCE. Saat ini berjalan dalam **mode demo**: semua data contoh, tersimpan di browser, tanpa server.

## Menjalankan

Perlu Node.js 20.9 atau lebih baru. Di Windows, klik dua kali `jalankan.bat` di folder utama, atau jalankan perintah berikut:

```bash
npm install
npm run dev
```

Buka <http://localhost:3000>, pilih **Coba demo**, atau masuk lewat **Buka toko contoh**.

## Perintah

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Mode pengembangan |
| `npm run build` lalu `npm start` | Versi produksi |
| `npm run typecheck` | Memeriksa tipe TypeScript |
| `npm run lint` | Memeriksa gaya dan batas antar lapisan |
| `npm test` | Uji aturan bisnis (Vitest) |
| `npm run test:e2e` | Uji browser (Playwright), setelah `npm run build` |

Sebelum uji browser pertama, jalankan `npx playwright install chromium`. Bila memakai Chrome yang sudah ada, isi `CHROME_PATH`.

## Susunan kode

```text
src/
├── app/          Rute. (marketing), (auth), dan (app)
├── domain/       Aturan bisnis murni, tanpa React
├── services/     Kontrak data dan implementasi demo
├── features/     Satu folder per modul
├── components/   Komponen reusable
├── hooks/        Akses data dan keadaan di alamat halaman
└── lib/          Format, CSV, utilitas
```

Arah ketergantungan: `app → features → components, hooks → services → domain`. ESLint menolak impor UI atau layanan dari `domain`.

## Mengganti demo dengan backend

UI hanya mengenal `CommerceGateway` di `src/services/contracts.ts`:

- `read(resource)` untuk mengambil data
- `run(command, input)` untuk mengubah data

Saat backend siap, buat `HttpGateway` dengan antarmuka yang sama lalu ganti satu baris di `src/services/index.ts`. Aturan di `services/demo/commands.ts` harus ditegakkan ulang di backend, karena pemeriksaan di browser bukan pengaman.

## Hal yang bisa dicoba

1. **Inbox → Nadia Putri → Balas sebagai pelanggan → "Setuju".** Stok ditahan dan pesanan menunggu bayar.
2. **Buka pesanannya → Lunas → Mulai kemas → Masukkan resi.** Dashboard dan stok ikut berubah.
3. **Tulis "minta diskon 50%".** AI menolak dan alasannya bisa dibuka.
4. **Menu akun → Lihat demo sebagai Gudang.** Pendapatan dan chat menghilang.
5. **Data demo → Simulasikan gangguan server.** Semua halaman menampilkan cara memulihkan.

## Batasan

- AI pada simulator memakai aturan sederhana, bukan model bahasa.
- Login, email, WhatsApp, dan Midtrans belum terhubung.
- PDF dibuat lewat dialog cetak browser. Untuk Excel tersedia CSV.
- Aplikasi dapat dipasang di layar utama, tetapi belum berjalan offline dan belum mengirim push notification.
- Foto produk disimpan di browser, jadi terbatas jumlahnya.
