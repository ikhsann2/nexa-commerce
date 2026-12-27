# NEXA COMMERCE

**From First Conversation to Completed Order — Automatically.**

![Status](https://img.shields.io/badge/status-Phase%201%3A%20PRD-2563EB)
![Kode](https://img.shields.io/badge/kode-belum%20dimulai-F59E0B)
![Bahasa](https://img.shields.io/badge/dokumen-Bahasa%20Indonesia-101828)

Bayangkan toko yang tetap melayani pembeli jam 11 malam. Pembeli bertanya di WhatsApp, langsung dijawab dengan harga dan stok yang benar, memesan, membayar, lalu besok paginya gudang tinggal mengemas.

Itulah yang ingin dibangun NEXA COMMERCE: asisten AI yang **menyelesaikan pesanan**, bukan sekadar membalas chat.

> **Status saat ini:** repo ini berisi PRD dan rekomendasi arsitektur. Aplikasinya belum dibuat, dan belum ada integrasi yang aktif.

## Masalah yang diselesaikan

Banyak toko online mencatat pesanan dari chat dengan tangan. Akibatnya balasan lambat, stok salah, pesanan terlewat, dan bukti transfer palsu bisa lolos.

## Cara kerjanya nanti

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

## Teknologi yang direncanakan

| Bagian | Teknologi | Kegunaannya |
|---|---|---|
| Tampilan | Next.js, React, TypeScript, Tailwind CSS, shadcn/ui | Website dan dashboard, nyaman di ponsel |
| Backend | Python, FastAPI, SQLAlchemy | Aturan bisnis dan API |
| Data | PostgreSQL, Redis | Penyimpanan aman dan pembaruan real-time |
| AI | LLM dengan tool calling, LangGraph | Memahami chat dan memanggil fungsi yang diizinkan |
| Integrasi | WhatsApp Cloud API, Midtrans | Chat dan pembayaran lewat jalur resmi |
| Pengujian | Vitest, Playwright, Pytest | Memastikan fitur benar-benar bekerja |
| Infrastruktur | Docker, GitHub Actions | Menjalankan dan merilis aplikasi |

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
| RFM (Versi 1.0) | Mengenali pelanggan setia dan yang mulai pergi |

## Dokumen

| Dokumen | Isi |
|---|---|
| [Analisis konsep dan risiko](docs/00-analisis-konsep-dan-risiko.md) | Temuan penting, 15 risiko, cakupan MVP, dan keputusan yang dibutuhkan |
| [PRD lengkap](docs/01-prd.md) | Persona, user journey, daftar fitur, kriteria uji, dan roadmap |
| [Rekomendasi arsitektur](docs/02-rekomendasi-arsitektur.md) | Diagram sistem, evaluasi teknologi, desain AI, dan keamanan |

## Perjalanan proyek

- [x] Phase 1: PRD dan rekomendasi arsitektur (menunggu persetujuan)
- [ ] Phase 2: Spesifikasi teknis
- [ ] Phase 3: Database dan API
- [ ] Phase 4: UI/UX dan design system
- [ ] Phase 5: Frontend
- [ ] Phase 6: Backend
- [ ] Phase 7: AI Agent
- [ ] Phase 8: Integrasi dan otomatisasi
- [ ] Phase 9: Pengujian, keamanan, dan optimasi
- [ ] Phase 10: Deployment

---

Dikembangkan oleh [@ikhsann2](https://github.com/ikhsann2).
