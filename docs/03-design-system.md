# Design System NEXA COMMERCE

| | |
|---|---|
| Versi | 1.0 |
| Tanggal | 27 Desember 2026 |
| Sumber token | [`apps/web/src/app/globals.css`](../apps/web/src/app/globals.css) |
| Dasar | [PRD](01-prd.md) dan bagian Visual Identity pada brief |

## 1. Gagasan utama

**Jejak pesanan.** Nexa menghubungkan percakapan dengan pesanan yang selesai. Hubungan itu digambar sebagai satu garis dengan lima perhentian: Chat, Stok, Bayar, Kirim, Selesai.

| Tempat | Fungsi jejak |
|---|---|
| Beranda | Kendali demo interaktif |
| Dashboard | Posisi seluruh pesanan saat ini |
| Tabel pesanan | Kemajuan tiap pesanan, terbaca sekilas |
| Detail pesanan | Tahap yang sudah dan belum dilewati |
| Logo | Huruf N yang berawal dan berakhir pada titik |

Hanya elemen ini yang boleh menonjol. Bagian lain sengaja tenang.

## 2. Prinsip

1. **Garis, bukan kartu.** Bagian halaman dipisahkan garis tipis. Bayangan hanya untuk benda yang melayang: dialog, menu, dan notifikasi.
2. **Radius punya arti.** Radius 6 px untuk yang bisa disentuh, 10 px untuk panel melayang dan balon chat. Tabel dan bagian halaman bersudut lurus.
3. **Warna punya tugas.** Biru untuk tindakan utama dan posisi sekarang. Hijau, kuning, dan merah hanya untuk status.
4. **Status selalu berupa ikon dan kata.** Tidak pernah warna saja.
5. **Angka bisa ditelusuri.** Grafik punya tampilan tabel, dan angka dashboard berasal dari daftar pesanan yang sama.
6. **Jujur.** Data contoh, simulasi, dan fitur yang belum terhubung selalu diberi keterangan.

## 3. Warna

| Token | Nilai | Pemakaian |
|---|---|---|
| `navy` | `#101828` | Jejak, bidang gelap, balon petugas |
| `ink` | `#172033` | Teks utama |
| `body` | `#475467` | Teks isi |
| `muted` | `#5D6B82` | Keterangan |
| `brand` | `#2563EB` | Tindakan utama |
| `brand-light` | `#60A5FA` | Aksen di bidang gelap |
| `canvas` | `#F8FAFC` | Latar sekunder |
| `line` | `#E4E9F0` | Garis pemisah |
| `control` | `#8793A8` | Batas isian |
| `success`, `warning`, `danger` | `#16A34A`, `#F59E0B`, `#DC2626` | Ikon status |

**Penyesuaian dari brief.** Teks sekunder pada brief, `#667085`, digelapkan sedikit agar tetap terbaca di latar berwarna. Warna status memiliki varian `-ink` untuk teks dan `-soft` untuk latar, karena warna aslinya kurang kontras sebagai teks.

**Grafik.** Kanal memakai biru `#2563EB`, jingga `#D97706`, dan toska `#0D9488` dengan urutan tetap. Ketiganya lolos pemeriksaan keterbedaan untuk buta warna dan kontras 3:1.

## 4. Tipografi

Satu keluarga huruf: **Geist**. Angka di tabel memakai lebar seragam (`tnum`).

| Token | Ukuran | Pemakaian |
|---|---|---|
| `5xl` | 64 px | Judul beranda |
| `3xl` | 36 px | Judul bagian situs, angka utama |
| `2xl` | 28 px | Angka penting |
| `xl` | 22 px | Judul halaman aplikasi |
| `base` | 16 px | Isi situs, judul bagian aplikasi |
| `sm` | 14 px | Isi aplikasi |
| `xs` | 12 px | Keterangan |

Isian di ponsel selalu 16 px supaya iOS tidak memperbesar halaman.

## 5. Tata letak

| Lebar | Navigasi | Data |
|---|---|---|
| Di bawah 768 px | Bilah bawah berisi empat halaman sesuai peran, ditambah Lainnya | Daftar |
| 768–1023 px | Bilah samping berupa ikon | Tabel, kolom sekunder disembunyikan |
| 1024 px ke atas | Bilah samping penuh, bisa dikecilkan | Tabel lengkap |

Dialog naik dari bawah di ponsel. Panel detail memenuhi layar ponsel dan menjadi panel samping di layar lebar.

## 6. Komponen

| Berkas | Isi |
|---|---|
| `ui/button.tsx` | Button, ButtonLink, IconButton |
| `ui/form.tsx` | Field, Input, Textarea, Select, SearchInput, Switch, Segmented |
| `ui/overlay.tsx` | Dialog, Sheet, Confirm, Menu, Popover |
| `ui/data-table.tsx` | DataTable, FilterTabs, Toolbar |
| `ui/display.tsx` | Badge, Avatar, ProductThumb, PageHeader, Facts, Notice |
| `ui/order-trail.tsx` | OrderTrail, TrailSteps |
| `ui/states.tsx` | Async, Skeleton, EmptyState, ErrorState |
| `charts/charts.tsx` | ChartFrame, RevenueChart, RankBars |
| `layout/` | AppShell, navigasi, pencarian cepat, logo |

`Async` memilih tampilan memuat, gagal, atau berhasil. Dengan begitu, tidak ada halaman yang lupa menangani salah satunya.

## 7. Bahasa antarmuka

- Tombol menyebut hasilnya: "Simpan resi", bukan "Kirim".
- Pesan salah menjelaskan perbaikannya: "Isi nomor resi, minimal 6 huruf atau angka."
- Istilah teknis dihindari. "Ditahan", bukan "reserved".
- Konfirmasi diminta hanya untuk tindakan yang sulit dibatalkan.

## 8. Aksesibilitas

Target WCAG 2.2 AA. Diuji otomatis dengan axe pada lebar 390 px dan 1440 px. Fokus keyboard selalu terlihat, gerakan dikurangi bila sistem memintanya, dan tombol di ponsel umumnya setinggi 44 px. Uji otomatis tidak menggantikan uji dengan pengguna pembaca layar, yang belum dilakukan.
