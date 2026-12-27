# Rekomendasi Arsitektur dan Teknologi

| | |
|---|---|
| Versi | 0.1 (menunggu persetujuan) |
| Tanggal | 27 Desember 2026 |
| Dasar | [PRD](01-prd.md) |

Ini rekomendasi awal untuk disetujui. Spesifikasi teknis rinci, ERD, dan kontrak API dikerjakan di Phase 2 dan 3.

## 1. Prinsip

1. **LLM mengusulkan, backend memutuskan.** Model tidak pernah menulis langsung ke database.
2. **Uang dan stok memakai aturan pasti.** Tidak ada penalaran AI di jalur itu.
3. **Simpan dulu, proses kemudian.** Webhook dicatat sebelum diolah agar tidak hilang.
4. **Mulai sebagai modular monolith.** Batas modul jelas, tetapi satu backend untuk dijalankan. Dipecah hanya bila ada kebutuhan nyata.
5. **Semua layanan luar lewat adapter** dengan mode mock yang diberi label.

## 2. Diagram arsitektur

```mermaid
flowchart TB
  subgraph Klien
    WEB[Next.js: website dan dashboard]
  end
  subgraph Eksternal
    WA[WhatsApp Cloud API]
    MT[Midtrans]
    LLM[Penyedia LLM]
    EM[Email]
  end
  subgraph Platform NEXA
    API[FastAPI: REST dan WebSocket]
    HOOK[Penerima webhook]
    CORE[Modul bisnis: katalog, stok, pesanan, pembayaran, CRM]
    POL[Mesin kebijakan dan persetujuan]
    AI[AI service: Sales Agent]
    WRK[Worker: outbox dan jadwal]
  end
  subgraph Data
    PG[(PostgreSQL)]
    RD[(Redis)]
    OBJ[(Object storage)]
  end
  WEB <-->|HTTPS dan WS| API
  WA --> HOOK
  MT --> HOOK
  HOOK --> PG
  API --> CORE
  CORE --> PG
  CORE --> OBJ
  WRK --> PG
  WRK <--> RD
  API <--> RD
  WRK --> AI
  AI --> LLM
  AI -->|panggilan tool| POL
  POL --> CORE
  WRK --> WA
  WRK --> MT
  WRK --> EM
```

### Cara bagian-bagian berkomunikasi

| Dari | Ke | Cara | Catatan |
|---|---|---|---|
| Frontend | Backend | REST, cookie sesi | Tipe TypeScript dihasilkan dari OpenAPI |
| Backend | Frontend | WebSocket | Hanya sinyal perubahan. Data tetap diambil lewat REST yang berizin |
| WhatsApp dan Midtrans | Backend | Webhook | Verifikasi signature, simpan, jawab cepat |
| Backend | Worker | Tabel outbox di PostgreSQL, dibangunkan Redis | Data dan pekerjaan tersimpan dalam satu transaksi |
| Worker | AI service | HTTP internal | Membawa konteks tenant yang ditandatangani |
| AI service | Modul bisnis | API tool internal | Selalu melewati mesin kebijakan |
| Worker | Layanan luar | Adapter | Timeout, retry terbatas, idempotency key |

## 3. Evaluasi teknologi

Versi adalah rilis stabil di registry npm dan PyPI saat dokumen ini ditulis. Versi dikunci di awal Phase 5 dan 6.

| Usulan awal | Rekomendasi | Alasan |
|---|---|---|
| Next.js App Router (16.5), React (19.3), TypeScript | **Pakai** | Halaman publik perlu SEO, dashboard perlu interaksi |
| Tailwind CSS (4.3), shadcn/ui, Lucide | **Pakai** | Komponen dimiliki sendiri sehingga tidak terlihat seperti template |
| TanStack Query, React Hook Form, Zod (4.6) | **Pakai** | Cache data server dan validasi form |
| Recharts (3.11) | **Pakai** | Cukup untuk grafik yang direncanakan |
| Zustand | **Tunda** | Tambahkan hanya bila state inbox memerlukannya |
| Python, FastAPI (0.168), Pydantic (2.14) | **Pakai** | Satu bahasa untuk backend dan AI |
| Prisma atau SQLAlchemy | **SQLAlchemy (2.1) dan Alembic** | Backend memakai Python |
| PostgreSQL | **Pakai** | Transaksi, constraint, dan Row-Level Security |
| Redis | **Pakai** | Rate limit, pub/sub, dan pembangun antrean. Bukan penyimpan data utama |
| pgvector dan RAG | **V1.0** | Katalog dicari dengan SQL. RAG baru berguna untuk dokumen kebijakan |
| LangGraph (1.3) | **Pakai, satu graph** | Alur agent eksplisit dan mudah diuji. Status bisnis tetap di database |
| OCR | **Tunda** | Bukti transfer bukan dasar konfirmasi, jadi belum ada manfaat bisnisnya |
| Temporal | **V2.0, bersama workflow builder** | MVP hanya butuh jadwal kedaluwarsa dan retry. Outbox dan worker sudah cukup |
| n8n | **Tidak dipakai** | Fungsinya tumpang tindih dengan Temporal |
| Docker, CI/CD, monitoring | **Pakai** | GitHub Actions, OpenTelemetry, dan pelacak error |

**Pemicu memakai Temporal lebih awal:** alur berjalan berhari-hari dengan banyak cabang, atau logika retry buatan sendiri mulai menumpuk.

## 4. Arsitektur AI Agent

```mermaid
flowchart LR
  IN[Pesan masuk] --> Q[Gabungkan pesan beruntun]
  Q --> G{AI aktif?}
  G -->|tidak| H[Petugas]
  G -->|ya| L[Sales Agent]
  L -->|minta tool| P{Mesin kebijakan}
  P -->|boleh| T[Jalankan tool]
  P -->|perlu izin| Q2[Antrean persetujuan]
  P -->|dilarang| X[Tolak dan catat]
  T --> L
  X --> L
  Q2 --> H
  L --> V{Pemeriksa output}
  V -->|lolos| S[Kirim atau jadikan saran]
  V -->|gagal dua kali| H
```

### Tool untuk MVP

| Tool | Jenis | Izin bawaan |
|---|---|---|
| `search_products` | Baca | Boleh |
| `get_variant_stock` | Baca | Boleh |
| `get_customer_context` | Baca | Boleh, hanya pelanggan pada percakapan itu |
| `quote_shipping` | Baca | Boleh |
| `create_draft_order` | Tulis | Boleh |
| `submit_customer_confirmation` | Tulis | Boleh, bila backend menemukan pesan persetujuan atas ringkasan terakhir |
| `apply_discount` | Tulis | Boleh sampai batas toko, selebihnya butuh persetujuan |
| `get_payment_status` | Baca | Boleh |
| `request_handoff` | Tulis | Boleh |

Tidak ada tool untuk menandai lunas, melakukan refund, mengubah harga, atau mengubah stok. Kemampuan yang tidak ada tidak dapat disalahgunakan.

### Aturan eksekusi

| Aturan | Nilai awal [HIPOTESIS] |
|---|---|
| Jeda penggabungan pesan | 4 detik |
| Batas waktu satu giliran | 30 detik |
| Panggilan tool per giliran | Maksimal 6 |
| Retry LLM | 2 kali, dengan jeda meningkat |
| Retry tool tulis | Hanya dengan idempotency key yang sama |
| Percakapan | Satu giliran AI pada satu waktu |

### Pertahanan prompt injection

Pesan pelanggan dan isi katalog diperlakukan sebagai data. `organization_id` dan `customer_id` diisi server, tidak pernah oleh model. Izin diperiksa di backend. Setelah itu barulah prompt menjadi lapisan tambahan.

## 5. Algoritma kunci

| Kebutuhan | Pendekatan |
|---|---|
| Mencegah stok ganda | `UPDATE` bersyarat dalam transaksi, ditambah constraint database |
| Mencegah pembayaran ganda | Unique constraint pada ID kejadian dan penguncian baris pesanan |
| Memeriksa webhook Midtrans | SHA-512 dari `order_id + status_code + gross_amount + server_key`, dibandingkan dalam waktu konstan, lalu dicek ulang ke API status |
| Status pesanan | Finite state machine dengan tabel transisi |
| Pencarian produk | Full-text search dan trigram PostgreSQL, tahan salah ketik |
| Pemeriksa output AI | Ekstraksi angka harga dan stok dari balasan, dicocokkan dengan hasil tool |
| Retry | Exponential backoff dengan jitter, lalu dead-letter queue |
| Segmentasi pelanggan (V1.0) | RFM |

Midtrans menyarankan penanganan notifikasi secara idempotent dan menyediakan API status sebagai pengecekan tambahan. [Sumber: Midtrans](https://docs.midtrans.com/reference/handle-notifications)

## 6. Multi-tenant dan keamanan

- Setiap tabel bisnis memiliki `organization_id`, dan foreign key menyertakannya.
- Row-Level Security aktif, dan akun database aplikasi tidak dapat melewatinya.
- Konteks tenant dipasang per transaksi, bukan per koneksi.
- Kredensial integrasi memakai envelope encryption dengan kunci di luar database.
- Sesi disimpan di server agar dapat dicabut. Permintaan tulis dilindungi dari CSRF.
- Log aplikasi menyamarkan nomor telepon, alamat, dan token.

## 7. Struktur repo yang diusulkan

```text
nexa-commerce/
├── apps/
│   └── web/                 # Next.js: website publik dan dashboard
├── services/
│   ├── api/                 # FastAPI: modul bisnis, webhook, worker
│   └── ai/                  # Sales Agent, prompt, evaluasi
├── packages/
│   └── api-types/           # Tipe TypeScript dari OpenAPI
├── infra/                   # Docker dan konfigurasi deployment
└── docs/
```

API dan AI service terpisah agar model dapat diganti atau diskalakan sendiri. Worker memakai kode yang sama dengan API, tetapi berjalan sebagai proses lain.

## 8. Deployment awal

MVP dapat berjalan di satu VPS dengan Docker Compose untuk API, AI service, worker, dan Redis. PostgreSQL sebaiknya memakai layanan terkelola karena backup dan pemulihannya paling penting. Frontend dapat berada di VPS yang sama atau di hosting Next.js. Lokasi server dan database dipilih setelah tinjauan hukum mengenai transfer data.

Lingkungan dipisah menjadi development, staging, dan production. Rahasia disimpan di secret manager. Repo hanya memuat `.env.example`.

## 9. Yang belum pasti

| Hal | Cara menjawab |
|---|---|
| Tarif resmi WhatsApp untuk Indonesia | Unduh rate card Meta |
| Nomor WhatsApp Business App dapat tetap dipakai bersama Cloud API | Cek dokumentasi dan uji dengan satu nomor |
| Model LLM terbaik untuk Bahasa Indonesia sehari-hari | Bandingkan beberapa model dengan set evaluasi yang sama |
| API kurir yang dipilih | Bandingkan cakupan, biaya, dan syarat kerja sama di V1.0 |
| Peran pengendali dan prosesor, serta transfer data | Konsultasi hukum sebelum pilot |

## 10. Langkah setelah disetujui

Phase 2 menghasilkan spesifikasi teknis dan catatan keputusan arsitektur. Phase 3 menghasilkan ERD, migrasi awal, dan kontrak OpenAPI. Coding aplikasi belum dimulai sebelum keduanya disetujui.
