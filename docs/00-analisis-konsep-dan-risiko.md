# Analisis Konsep dan Risiko NEXA COMMERCE

| | |
|---|---|
| Versi | 0.1 (menunggu persetujuan) |
| Tanggal | 27 Desember 2026 |
| Dibaca sebelum | [PRD](01-prd.md) |

Dokumen ini menjawab tiga pertanyaan: apa inti nilai produk ini, apa yang bisa menggagalkannya, dan apa yang sebaiknya dibangun lebih dulu.

**Penanda yang dipakai di semua dokumen**

- **[FAKTA]**: berasal dari sumber yang dicantumkan.
- **[ASUMSI]**: perkiraan kerja yang belum diuji.
- **[HIPOTESIS]**: angka target awal yang harus dibuktikan lewat pilot.
- **[KEPUTUSAN]**: pilihan yang diusulkan dan butuh persetujuan pemilik produk.

---

## 1. Inti konsep

Penjual online di Indonesia menerima pesanan lewat chat, lalu menyalinnya secara manual ke catatan stok, rekening, dan pengiriman. NEXA COMMERCE menutup celah antara **percakapan** dan **transaksi**: pesan pelanggan berubah menjadi pesanan yang stoknya sudah dicek, pembayarannya diverifikasi dari sumber resmi, dan statusnya tercatat.

Nilai utamanya bukan "AI yang bisa mengobrol", karena itu mudah ditiru. Nilainya adalah **AI yang tindakannya bisa dipercaya**. Harga tidak dikarang, stok tidak terjual dua kali, dan uang tidak dianggap masuk sebelum benar-benar masuk.

Seluruh keputusan di bawah diturunkan dari kalimat itu.

## 2. Temuan penting

### 2.1 Balasan WhatsApp tidak lagi gratis

**[FAKTA]** Sejak 1 Oktober 2026 Meta mengenakan biaya untuk pesan layanan biasa. Setiap nomor bisnis mendapat 1.000 pesan layanan gratis per bulan. Template utilitas yang dikirim di dalam jendela layanan 24 jam juga berbayar, dan tidak ikut jatah gratis itu. [Sumber: Meta](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing)

**[FAKTA]** Tarif pesan layanan ke Indonesia yang dicantumkan salah satu penyedia adalah USD 0,025 per pesan. [Sumber: SleekFlow](https://help.sleekflow.io/en_US/pricing). Tarif resmi harus dicek ulang di rate card Meta sebelum menentukan harga langganan.

Dampaknya pada satu toko **[ASUMSI: 500 percakapan dan 200 pesanan per bulan, 2 template utilitas per pesanan, semua tarif USD 0,025]**:

| Gaya balasan AI | Pesan layanan | Kena biaya | Template utilitas | Total per bulan |
|---|---|---|---|---|
| 8 balon pesan per percakapan | 4.000 | 3.000 | 400 | **USD 85** |
| 4 balon pesan per percakapan | 2.000 | 1.000 | 400 | **USD 35** |

**[KEPUTUSAN]** Hemat pesan menjadi syarat produk, bukan optimasi belakangan:

- AI menunggu jeda singkat agar beberapa pesan beruntun dijawab dalam satu balasan.
- Satu giliran AI menghasilkan paling banyak satu balon pesan, kecuali perlu mengirim gambar.
- Biaya pesan ditampilkan ke pemilik toko dan ditagih Meta langsung ke akun WhatsApp Business milik toko.

### 2.2 AI wajib tetap berada di urusan toko

**[FAKTA]** Sejak 15 Januari 2026 ketentuan WhatsApp Business melarang chatbot serbaguna. Bisnis yang memakai AI untuk melayani pelanggannya sendiri tidak terkena larangan itu. [Sumber: TechCrunch](https://techcrunch.com/2025/10/18/whatssapp-changes-its-terms-to-bar-general-purpose-chatbots-from-its-platform)

**[KEPUTUSAN]** Agent hanya melayani topik toko: produk, pesanan, pembayaran, pengiriman, dan kebijakan toko. Permintaan di luar itu ditolak dengan sopan. Perilaku ini diuji, bukan hanya ditulis di prompt.

### 2.3 Aturan pelindungan data mulai berlaku sebentar lagi

**[FAKTA]** PP Nomor 33 Tahun 2026, aturan pelaksana UU PDP, berlaku mulai 16 Januari 2027. Penerapan AI termasuk pemicu penilaian dampak, transfer data ke luar negeri harus memakai mekanisme tertentu, dan denda administratif dapat mencapai 2% pendapatan tahunan. [Sumber: SIP Law Firm](https://siplawfirm.id/resources/pp-33-2026-pelindungan-data-pribadi)

**[ASUMSI]** Toko berperan sebagai pengendali data pelanggannya, dan NEXA sebagai prosesor. Pengiriman isi chat ke penyedia LLM di luar negeri kemungkinan besar tergolong transfer lintas batas. Keduanya perlu dikonfirmasi penasihat hukum sebelum pilot dengan pelanggan nyata.

### 2.4 Instagram mewajibkan jalur ke manusia

**[FAKTA]** Aplikasi yang memakai Instagram Messaging API wajib menyediakan eskalasi ke manusia, dan akses data nyata memerlukan App Review. [Sumber: Meta](https://developers.facebook.com/documentation/business-messaging/instagram-messaging/overview.md)

**[KEPUTUSAN]** Human handoff dibangun sejak MVP. Instagram menyusul di Versi 1.0 karena jadwal App Review tidak kita kendalikan.

### 2.5 Sembilan agent tidak berarti sembilan LLM

Bila setiap agent adalah LLM yang saling berbicara, biaya, waktu tunggu, dan titik kesalahan ikut berlipat. Beberapa di antaranya bahkan tidak boleh memakai LLM. Status pembayaran, misalnya, adalah fakta dari payment gateway dan bukan hasil penalaran.

**[KEPUTUSAN]** Sembilan peran tetap ada dan tetap terlihat di AI Agent Center, tetapi mesinnya berbeda:

| Peran | Mesin | Alasan |
|---|---|---|
| Sales Agent | LLM + tools | Perlu memahami bahasa alami |
| Product Agent | Query database, dipanggil sebagai tool | Harga dan stok harus persis |
| Customer Memory Agent | Query database, ringkasan LLM menyusul | Riwayat adalah data |
| Order Agent | Layanan dengan aturan pasti | Hitungan dan status tidak boleh ditebak |
| Payment Agent | Layanan dengan aturan pasti, **tanpa LLM** | Menyangkut uang |
| Shipping Agent | Layanan dengan aturan pasti | Tarif dan resi berasal dari sumber resmi |
| Retention Agent | Aturan memilih penerima, LLM menulis draf | Consent tidak boleh ditafsirkan AI |
| Analytics Agent | SQL menghitung, LLM menjelaskan | Angka harus bisa ditelusuri |
| Supervisor Agent | Mesin kebijakan dengan aturan pasti | Pengaman tidak boleh bisa dibujuk |

### 2.6 Cakupan penuh terlalu besar untuk rilis pertama

Dokumen awal memuat 14 modul, 8 halaman publik, dan 16 halaman aplikasi. Membangun semuanya sekaligus berisiko menghasilkan banyak layar yang setengah berfungsi. Itu bertentangan dengan aturan proyek sendiri: tidak ada tombol tanpa aksi dan tidak ada integrasi pura-pura.

## 3. Daftar risiko

Skala: R = rendah, S = sedang, T = tinggi.

| ID | Risiko | Peluang | Dampak | Penanganan | Tanda awal |
|---|---|---|---|---|---|
| R-01 | AI menyebut harga atau stok yang salah | S | T | Harga dan stok hanya dari tool; pemeriksa output membandingkan angka dengan hasil tool sebelum pesan terkirim | Evaluasi menemukan angka tanpa sumber |
| R-02 | Stok terjual dua kali | S | T | Reservasi stok dalam transaksi database, constraint `reserved <= on_hand` | Pesanan dibatalkan karena stok habis |
| R-03 | Stok NEXA berbeda dengan marketplace | T | T | Stok pengaman per varian, impor CSV, kejelasan bahwa sinkronisasi belum ada di MVP | Banyak penyesuaian stok manual |
| R-04 | Webhook pembayaran palsu atau ganda | S | T | Verifikasi signature, cek ulang ke API status, pemrosesan idempotent | Webhook ditolak meningkat |
| R-05 | Pembayaran masuk setelah pesanan batal | S | S | Masuk antrean pengecualian, tidak otomatis dihidupkan lagi | Isi antrean pengecualian |
| R-06 | Data antar toko bocor | R | T | `organization_id` wajib, Row-Level Security, tes isolasi di CI | Satu saja tes isolasi gagal |
| R-07 | Pelanggan memanipulasi AI lewat chat | T | T | Izin ditegakkan backend, bukan prompt; diskon di atas batas butuh persetujuan | Panggilan tool yang ditolak meningkat |
| R-08 | Nomor WhatsApp dibatasi Meta | S | T | API resmi, opt-in, opt-out, batas frekuensi, topik terbatas | Peringkat kualitas nomor turun |
| R-09 | Biaya pesan dan LLM melebihi harga langganan | S | T | Batas pemakaian per paket, penggabungan balasan, pencatatan biaya per percakapan | Biaya per pesanan naik |
| R-10 | Pemilik toko tidak berani mengaktifkan AI | T | T | Mode Saran lebih dulu, Mode Otomatis setelah pemilik yakin; riwayat tindakan yang bisa dibaca | Pilot berhenti di Mode Saran |
| R-11 | Onboarding WhatsApp dan Midtrans terlalu rumit | T | S | Panduan bertahap, status verifikasi, simulator agar toko bisa mencoba dulu | Banyak pendaftar berhenti di langkah kanal |
| R-12 | Kewajiban PDP belum terpenuhi | S | T | DPIA, perjanjian pemrosesan data, penghapusan data, review hukum | Belum ada dokumen sebelum pilot |
| R-13 | Platform menawarkan agent sendiri. Halaman harga Meta sudah mencantumkan "Meta Business Agent" | T | S | Unggul di sisi operasional: stok, pesanan, pembayaran, lintas kanal | Calon pelanggan membandingkan langsung |
| R-14 | Nama "NEXA" bentrok dengan merek lain | S | S | Penelusuran merek di DJKI sebelum membeli domain dan materi pemasaran | Hasil penelusuran |
| R-15 | Ketergantungan pada satu penyedia LLM | S | S | Lapisan adapter dan set evaluasi yang sama untuk semua model | Gangguan atau kenaikan harga penyedia |

## 4. MVP yang realistis

**[KEPUTUSAN]** MVP membuktikan satu alur secara utuh:

> Pelanggan bertanya di WhatsApp → AI menjawab dari katalog → draf pesanan dibuat → pelanggan setuju → stok ditahan → pembayaran terverifikasi → gudang mengirim → pesanan selesai.

**Sasaran pilot [ASUMSI]:** toko online dengan 1–5 orang tim, ratusan percakapan per bulan, 20–500 varian produk, dan penjualan utama lewat WhatsApp.

| Masuk MVP | Ditunda | Alasan penundaan |
|---|---|---|
| WhatsApp Cloud API dan simulator chat | Instagram, chat website, marketplace | Satu kanal cukup untuk membuktikan alur |
| Satu Sales Agent, Mode Saran dan Otomatis | Agent retensi dan analitik | Perlu data transaksi lebih dulu |
| Katalog, varian, impor CSV | Impor Excel, ekspor katalog | CSV bisa dibuat dari Excel |
| Reservasi stok, riwayat, stok minimum | Prediksi dan rekomendasi restock | Prediksi tanpa histori hanya tebakan |
| Midtrans dan transfer manual yang dikonfirmasi manusia | Xendit, COD, refund lewat API | Satu gateway dulu, lewat adapter |
| Tarif ongkir per zona dan input resi manual | API kurir, pelacakan otomatis | Bergantung kerja sama pihak ketiga |
| Inbox, handoff, antrean persetujuan, audit log | Workflow builder visual | Alur MVP sudah pasti, belum perlu dirakit pengguna |
| Dashboard ringkas | Laporan PDF dan Excel lengkap | Ekspor CSV pesanan sudah cukup untuk pilot |

**Ukuran MVP berhasil:** toko pilot menyelesaikan pesanan nyata dari awal sampai akhir, tanpa pesanan ganda, tanpa stok minus, dan tanpa pembayaran yang salah ditandai lunas.

## 5. Keputusan yang dibutuhkan

| No | Pertanyaan | Usulan |
|---|---|---|
| 1 | Setuju MVP hanya WhatsApp? | Ya |
| 2 | Dana pembayaran masuk ke mana? | Langsung ke akun Midtrans milik toko. NEXA tidak menampung dana agar tidak masuk wilayah perizinan jasa pembayaran |
| 3 | COD perlu ada di MVP? | Tidak, kecuali calon toko pilot sebagian besar memakai COD |
| 4 | Siapa toko pilot pertama? | Perlu 3–5 toko yang bersedia **[ASUMSI]** |
| 5 | Nama NEXA dipertahankan? | Ya, setelah penelusuran merek |
