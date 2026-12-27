# NEXA COMMERCE

**From First Conversation to Completed Order — Automatically.**

![Status](https://img.shields.io/badge/status-Frontend%20demo-2563EB)
![Data](https://img.shields.io/badge/data-contoh-F59E0B)
![Bahasa](https://img.shields.io/badge/dokumen-Bahasa%20Indonesia-101828)

Bayangkan toko yang tetap melayani pembeli jam 11 malam. Pembeli bertanya di WhatsApp, langsung dijawab dengan harga dan stok yang benar, memesan, membayar, lalu besok paginya gudang tinggal mengemas.

Itulah yang ingin dibangun NEXA COMMERCE: asisten AI yang **menyelesaikan pesanan**, bukan sekadar membalas chat.

> **Status saat ini:** tampilan lengkap sudah bisa dicoba dengan data contoh. Backend, AI sungguhan, WhatsApp, dan Midtrans belum terhubung.

![Beranda Nexa Commerce](docs/images/beranda.jpg)

| Ringkasan toko | Inbox dengan AI |
|---|---|
| ![Dashboard](docs/images/dashboard.jpg) | ![Inbox](docs/images/inbox.jpg) |

<p align="center"><img src="docs/images/ponsel.jpg" alt="Tampilan ponsel: ringkasan, inbox, pesanan, dan stok" width="820"></p>

## Coba sendiri

**Windows:** pasang [Node.js](https://nodejs.org) versi LTS, unduh proyek ini, lalu klik dua kali `jalankan.bat`. Paket dipasang otomatis dan browser terbuka sendiri.

**Lewat terminal:**

```bash
git clone https://github.com/ikhsann2/nexa-commerce
cd nexa-commerce/apps/web
npm install
npm run dev
```

Buka <http://localhost:4100>, pilih **Coba demo**, lalu buka Inbox dan balas chat sebagai pelanggan. Lihat pesanan, stok, dan pendapatannya ikut berubah. [Panduan lengkap](apps/web/README.md)

## Masalah yang diselesaikan

Banyak toko online mencatat pesanan dari chat dengan tangan. Akibatnya balasan lambat, stok salah, pesanan terlewat, dan bukti transfer palsu bisa lolos.

## Cara kerjanya

```mermaid
flowchart LR
  A[Pelanggan chat] --> B[AI cek harga dan stok]
  B --> C[Draf pesanan]
  C --> D[Pelanggan setuju]
  D --> E[Stok ditahan]
  E --> F[Pembayaran terverifikasi]
  F --> G[Gudang mengirim]
  G --> H[Pesanan selesai]
```

## Yang membuatnya berbeda

- **AI tidak boleh mengarang harga.** Setiap angka dicocokkan dengan data toko sebelum pesan terkirim.
- **Foto bukti transfer tidak cukup.** Pesanan lunas hanya setelah payment gateway atau petugas berwenang memastikannya.
- **Barang terakhir tidak terjual dua kali.** Stok ditahan begitu pelanggan setuju.
- **Manusia tetap memegang kendali.** Petugas bisa mengambil alih chat kapan saja, dan refund wajib disetujui.
- **Semua tindakan AI tercatat.** Pemilik toko bisa melihat apa yang dilakukan AI dan alasannya.

## Teknologi

| Bagian | Teknologi | Kegunaannya | Status |
|---|---|---|---|
| Tampilan | Next.js, React, TypeScript, Tailwind CSS, Radix UI, Recharts | Website dan dashboard, nyaman di ponsel | Jadi |
| Backend | Python, FastAPI, SQLAlchemy | Aturan bisnis dan API | Direncanakan |
| Data | PostgreSQL, Redis | Penyimpanan aman dan pembaruan real-time | Direncanakan |
| AI | LLM dengan tool calling, LangGraph | Memahami chat dan memanggil fungsi yang diizinkan | Direncanakan |
| Integrasi | WhatsApp Cloud API, Midtrans | Chat dan pembayaran lewat jalur resmi | Direncanakan |
| Pengujian | Vitest, Playwright, Pytest | Memastikan fitur benar-benar bekerja | Vitest dan Playwright berjalan |
| Infrastruktur | Docker, GitHub Actions | Menguji dan merilis aplikasi | GitHub Actions terpasang |

## Algoritma dan metode

| Metode | Penjelasan sederhana |
|---|---|
| Tool calling | AI meminta data ke sistem, bukan menebak |
| Finite state machine | Status pesanan hanya bisa bergerak di jalur yang sah |
| Reservasi stok atomik | Dua pembeli tidak bisa mengambil barang terakhir yang sama |
| Idempotency | Pemberitahuan bayar yang datang 10 kali tetap dihitung sekali |
| Verifikasi signature SHA-512 | Menolak pemberitahuan pembayaran palsu |
| Pencarian trigram | Produk tetap ketemu walau salah ketik |
| Row-Level Security | Data satu toko tidak terlihat toko lain |
| RFM | Mengenali pelanggan setia dan yang mulai pergi |

## Dokumen

| Dokumen | Isi |
|---|---|
| [Analisis konsep dan risiko](docs/00-analisis-konsep-dan-risiko.md) | Temuan penting, 15 risiko, cakupan MVP, dan keputusan yang dibutuhkan |
| [PRD lengkap](docs/01-prd.md) | Persona, user journey, daftar fitur, kriteria uji, dan roadmap |
| [Rekomendasi arsitektur](docs/02-rekomendasi-arsitektur.md) | Diagram sistem, evaluasi teknologi, desain AI, dan keamanan |
| [Design system](docs/03-design-system.md) | Gagasan visual, warna, tipografi, dan komponen |

## Perjalanan proyek

- [x] Phase 1: PRD dan rekomendasi arsitektur 
- [ ] Phase 2: Spesifikasi teknis
- [ ] Phase 3: Database dan API
- [x] Phase 4: UI/UX dan design system
- [x] Phase 5: Frontend dengan data contoh
- [ ] Phase 6: Backend
- [ ] Phase 7: AI Agent
- [ ] Phase 8: Integrasi dan otomatisasi
- [ ] Phase 9: Pengujian, keamanan, dan optimasi
- [ ] Phase 10: Deployment

---

Dikembangkan oleh [@ikhsann2](https://github.com/ikhsann2).
