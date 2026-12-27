import type { Agent, Integration, Member, Product, ProductKind, ShippingZone, Variant, Workflow } from "@/domain/types";
import { DAY } from "@/domain/metrics";

type Color = [name: string, hex: string, code: string];

const NAVY: Color = ["Navy", "#26345c", "NV"];
const BLACK: Color = ["Hitam", "#26262b", "HT"];
const WHITE: Color = ["Putih", "#f1f1ee", "PT"];
const PINK: Color = ["Dusty Pink", "#d3a2a6", "DP"];
const SAGE: Color = ["Sage", "#9bac93", "SG"];
const CREAM: Color = ["Krem", "#e3d3bb", "KR"];
const MAUVE: Color = ["Mauve", "#a5839a", "MV"];
const BROWN: Color = ["Cokelat", "#7d5a45", "CK"];
const GREY: Color = ["Abu", "#9a9da3", "AB"];
const OLIVE: Color = ["Olive", "#6e7050", "OL"];
const KHAKI: Color = ["Khaki", "#b9a27d", "KH"];
const LAVENDER: Color = ["Lavender", "#b9aed3", "LV"];

interface Draft {
  id: string;
  code: string;
  name: string;
  category: string;
  kind: ProductKind;
  price: number;
  colors: Color[];
  sizes: string[];
  description: string;
  promo?: number;
  /** Stok akhir per varian, berurutan warna lalu ukuran. */
  stock: number[];
}

const DRAFTS: Draft[] = [
  { id: "aira", code: "AIR", name: "Gamis Aira", category: "Gamis", kind: "gamis", price: 289000, colors: [NAVY, PINK], sizes: ["M", "L", "XL"], stock: [14, 9, 6, 12, 5, 2], description: "Gamis crinkle premium dengan kancing depan, ramah busui. Tidak menerawang dan tidak perlu disetrika." },
  { id: "naura", code: "NAU", name: "Gamis Naura", category: "Gamis", kind: "gamis", price: 319000, colors: [SAGE, BLACK], sizes: ["M", "L", "XL"], promo: 12, stock: [8, 11, 4, 16, 13, 7], description: "Gamis ceruty dua lapis dengan potongan A-line. Cocok untuk acara keluarga." },
  { id: "selma", code: "SEL", name: "Tunik Selma", category: "Tunik", kind: "tunik", price: 189000, colors: [WHITE, BROWN], sizes: ["M", "L"], stock: [18, 10, 3, 0], description: "Tunik katun linen dengan saku samping dan belahan bawah. Adem untuk harian." },
  { id: "lila", code: "LIL", name: "Hijab Voal Lila", category: "Hijab", kind: "hijab", price: 65000, colors: [CREAM, NAVY, MAUVE, BLACK], sizes: [""], stock: [42, 36, 8, 51], description: "Voal ultrafine 110 x 110 cm, tegak di dahi dan mudah dibentuk." },
  { id: "rumi", code: "RUM", name: "Hijab Instan Rumi", category: "Hijab", kind: "hijab", price: 79000, colors: [BLACK, GREY], sizes: [""], stock: [27, 6], description: "Hijab instan jersey dengan pet antem. Tinggal pakai." },
  { id: "safiya", code: "SAF", name: "Mukena Safiya", category: "Mukena", kind: "mukena", price: 345000, colors: [WHITE, LAVENDER], sizes: [""], stock: [9, 4], description: "Mukena katun rayon dengan renda tepi, termasuk tas penyimpanan." },
  { id: "hana", code: "HAN", name: "Kulot Hana", category: "Celana", kind: "celana", price: 169000, colors: [BLACK, KHAKI], sizes: ["M", "L", "XL"], stock: [15, 19, 8, 7, 6, 0], description: "Kulot crinkle airflow dengan pinggang karet penuh dan dua saku." },
  { id: "dira", code: "DIR", name: "Outer Dira", category: "Outer", kind: "outer", price: 229000, colors: [OLIVE, BLACK], sizes: ["Semua ukuran"], stock: [11, 3], description: "Outer linen panjang lutut dengan tali pinggang lepas pasang." },
  { id: "zayn", code: "ZAY", name: "Koko Zayn", category: "Koko", kind: "koko", price: 219000, colors: [NAVY, WHITE], sizes: ["M", "L", "XL"], stock: [10, 12, 9, 13, 8, 5], description: "Koko lengan panjang katun toyobo dengan bordir kerah." },
  { id: "ciput", code: "CIP", name: "Ciput Rajut", category: "Aksesori", kind: "ciput", price: 25000, colors: [BLACK, WHITE], sizes: [""], stock: [64, 38], description: "Ciput rajut lembut, tidak membuat pusing." },
];

export function seedProducts(now: number): Product[] {
  return DRAFTS.map((draft) => ({
    id: draft.id,
    name: draft.name,
    category: draft.category,
    kind: draft.kind,
    description: draft.description,
    status: "active",
    promo: draft.promo ? { percent: draft.promo, until: new Date(now + 9 * DAY).toISOString() } : undefined,
    variants: draft.colors.flatMap(([color, hex, code], colorIndex) =>
      draft.sizes.map((size, sizeIndex): Variant => {
        const sku = [draft.code, code, size === "Semua ukuran" ? "" : size].filter(Boolean).join("-");
        return {
          id: sku.toLowerCase(),
          sku,
          color,
          hex,
          size,
          price: draft.price + (size === "XL" ? 10000 : 0),
          onHand: draft.stock[colorIndex * draft.sizes.length + sizeIndex] ?? 0,
          reserved: 0,
          safety: draft.price > 200000 ? 1 : 2,
          min: draft.price > 200000 ? 3 : 6,
        };
      }),
    ),
  }));
}

export const ZONES: ShippingZone[] = [
  { id: "bdg", name: "Bandung Raya", cities: ["Bandung", "Cimahi", "Sumedang"], price: 10000, eta: "1 hari" },
  { id: "jbd", name: "Jabodetabek", cities: ["Jakarta", "Bogor", "Depok", "Tangerang", "Bekasi"], price: 14000, eta: "1–2 hari" },
  { id: "jwa", name: "Jawa lainnya", cities: ["Semarang", "Yogyakarta", "Surabaya", "Malang", "Solo", "Cirebon"], price: 21000, eta: "2–3 hari" },
  { id: "luar", name: "Luar Jawa", cities: ["Medan", "Palembang", "Makassar", "Banjarmasin", "Denpasar", "Padang"], price: 38000, eta: "3–5 hari" },
];

/** Nama fiktif; nomor memakai blok 0812-0000 agar jelas bukan nomor asli. */
export const CUSTOMERS: [name: string, city: string, address: string][] = [
  ["Nadia Putri", "Bandung", "Jl. Melati Indah 14, Antapani"],
  ["Fitri Handayani", "Surabaya", "Jl. Kenanga 8, Gubeng"],
  ["Laila Rahmah", "Depok", "Perum Griya Asri C5, Beji"],
  ["Yusuf Maulana", "Bekasi", "Jl. Cendana 21, Jatiasih"],
  ["Putri Ayuningtyas", "Semarang", "Jl. Puspa 3, Tembalang"],
  ["Maryam Zahra", "Medan", "Jl. Anggrek 77, Medan Baru"],
  ["Intan Permata", "Jakarta", "Jl. Flamboyan 12, Tebet"],
  ["Bagas Pratama", "Yogyakarta", "Jl. Wijaya 5, Depok Sleman"],
  ["Salma Azzahra", "Bogor", "Jl. Pinus 30, Tanah Sareal"],
  ["Rahmi Oktaviani", "Padang", "Jl. Mawar 9, Lubuk Begalung"],
  ["Dewi Lestari", "Malang", "Jl. Cempaka 44, Lowokwaru"],
  ["Aisyah Nuraini", "Tangerang", "Cluster Teratai B2, Serpong"],
  ["Hana Fauziah", "Cimahi", "Jl. Dahlia 17, Cimahi Utara"],
  ["Wulan Sari", "Solo", "Jl. Seruni 6, Banjarsari"],
  ["Tiara Kusuma", "Jakarta", "Jl. Bougenville 3, Cilandak"],
  ["Nurul Hidayah", "Makassar", "Jl. Kamboja 25, Rappocini"],
  ["Siti Khadijah", "Palembang", "Jl. Teratai 11, Ilir Barat"],
  ["Anisa Rahmawati", "Bandung", "Jl. Tulip 2, Buahbatu"],
  ["Farhan Hidayat", "Cirebon", "Jl. Sakura 19, Kesambi"],
  ["Mega Wulandari", "Denpasar", "Jl. Kemuning 7, Renon"],
  ["Zahra Amalia", "Sumedang", "Jl. Aster 10, Jatinangor"],
  ["Lina Marlina", "Banjarmasin", "Jl. Soka 15, Banjarmasin Utara"],
];

const FIRST = ["Alya", "Bella", "Citra", "Dinda", "Elsa", "Farah", "Gita", "Hesti", "Indah", "Jihan", "Kirana", "Luthfi", "Mira", "Novi", "Okta", "Prita", "Qonita", "Rara", "Sinta", "Tasya", "Ulfa", "Vina", "Widya", "Yuni"];
const LAST = ["Ramadhani", "Safitri", "Hasanah", "Kurniawan", "Anggraeni"];
const STREETS = ["Jl. Merpati", "Jl. Kutilang", "Jl. Rajawali", "Jl. Cendrawasih", "Jl. Nuri", "Jl. Gelatik"];

/** Pelanggan tambahan agar sebaran pembelian mirip toko sungguhan. */
export function extraCustomers(): [name: string, city: string, address: string][] {
  const cities = ZONES.flatMap((zone) => zone.cities);
  return Array.from({ length: 96 }, (_, index) => [
    `${FIRST[index % FIRST.length]} ${LAST[(index + Math.floor(index / FIRST.length)) % LAST.length]}`,
    cities[(index * 7) % cities.length]!,
    `${STREETS[index % STREETS.length]} ${3 + ((index * 11) % 90)}`,
  ]);
}

export const AGENTS: Agent[] = [
  { id: "sales", name: "Sales Agent", enabled: true, engine: "LLM", goal: "Memahami kebutuhan pelanggan dan menuntun sampai pesanan disetujui.", trigger: "Pesan pelanggan masuk", input: "Isi pesan, riwayat percakapan, profil toko", output: "Satu balasan, atau penyerahan ke petugas", tools: ["search_products", "get_variant_stock", "quote_shipping", "create_draft_order", "apply_discount", "request_handoff"], access: "Percakapan yang sedang ditangani", onError: "Coba ulang dua kali, lalu serahkan ke petugas" },
  { id: "product", name: "Product Agent", enabled: true, engine: "Aturan pasti", goal: "Memberi harga dan stok yang persis sama dengan katalog.", trigger: "Diminta Sales Agent", input: "Kata kunci, warna, ukuran", output: "Daftar varian dengan harga dan stok tersedia", tools: ["search_products", "get_variant_stock"], access: "Katalog dan stok, hanya baca", onError: "Laporkan data tidak tersedia, tanpa tebakan" },
  { id: "memory", name: "Customer Memory Agent", enabled: true, engine: "Aturan pasti", goal: "Mengambil riwayat pelanggan yang relevan.", trigger: "Percakapan dibuka", input: "Identitas pelanggan pada percakapan", output: "Pesanan terakhir, ukuran yang biasa dibeli, catatan", tools: ["get_customer_context"], access: "Satu pelanggan pada percakapan itu", onError: "Lanjutkan tanpa riwayat" },
  { id: "order", name: "Order Agent", enabled: true, engine: "Aturan pasti", goal: "Membuat pesanan dan menahan stok.", trigger: "Pelanggan menyetujui ringkasan", input: "Draf pesanan dan pesan persetujuan", output: "Pesanan bernomor dengan status sah", tools: ["create_draft_order", "submit_customer_confirmation"], access: "Pesanan dan reservasi stok", onError: "Batalkan seluruh langkah, stok tidak berubah" },
  { id: "payment", name: "Payment Agent", enabled: true, engine: "Aturan pasti", goal: "Memastikan uang benar-benar diterima.", trigger: "Pemberitahuan dari payment gateway", input: "Webhook dan status transaksi resmi", output: "Pesanan lunas, atau tugas pengecekan", tools: ["get_payment_status"], access: "Status transaksi, hanya baca", onError: "Tahan status dan buat tugas untuk petugas" },
  { id: "shipping", name: "Shipping Agent", enabled: true, engine: "Aturan pasti", goal: "Menghitung ongkir dan mengabarkan resi.", trigger: "Alamat diisi atau resi dimasukkan", input: "Kota tujuan, nomor resi", output: "Ongkir, estimasi, pemberitahuan pelanggan", tools: ["quote_shipping"], access: "Tarif zona dan data pengiriman", onError: "Serahkan tujuan tanpa tarif ke petugas" },
  { id: "retention", name: "Retention Agent", enabled: false, engine: "Aturan + LLM", goal: "Menyapa kembali pelanggan yang mulai menjauh.", trigger: "Jadwal harian", input: "Riwayat pembelian dan status izin promosi", output: "Draf pesan untuk disetujui", tools: ["get_customer_context"], access: "Pelanggan yang mengizinkan promosi", onError: "Lewati pelanggan dan catat alasannya" },
  { id: "analytics", name: "Analytics Agent", enabled: true, engine: "Aturan + LLM", goal: "Menjelaskan perubahan angka penjualan.", trigger: "Laporan dibuka", input: "Hasil hitungan laporan", output: "Penjelasan singkat dengan rujukan angka", tools: [], access: "Data agregat, hanya baca", onError: "Tampilkan angka tanpa penjelasan" },
  { id: "supervisor", name: "Supervisor Agent", enabled: true, locked: true, engine: "Aturan pasti", goal: "Memeriksa izin setiap tindakan dan mencocokkan angka sebelum pesan terkirim.", trigger: "Setiap panggilan tool dan setiap balasan", input: "Tindakan yang diminta", output: "Boleh, perlu persetujuan, atau ditolak", tools: [], access: "Kebijakan toko", onError: "Tolak tindakan" },
];

export const MEMBERS: Omit<Member, "lastSeen">[] = [
  { id: "m1", name: "Rina Marlina", email: "rina@rumahsafa.example", role: "owner", status: "active" },
  { id: "m2", name: "Maya Anggraini", email: "maya@rumahsafa.example", role: "supervisor", status: "active" },
  { id: "m3", name: "Dimas Saputra", email: "dimas@rumahsafa.example", role: "sales", status: "active" },
  { id: "m4", name: "Sari Wahyuni", email: "sari@rumahsafa.example", role: "cs", status: "active" },
  { id: "m5", name: "Agus Setiawan", email: "agus@rumahsafa.example", role: "warehouse", status: "active" },
];

export const INTEGRATIONS: Integration[] = [
  { id: "whatsapp", name: "WhatsApp Business", group: "Kanal", description: "Menerima dan membalas chat lewat Cloud API resmi dari Meta.", stage: "MVP", status: "mock", saved: {}, fields: [{ key: "phoneId", label: "Phone number ID", secret: false }, { key: "wabaId", label: "WhatsApp Business Account ID", secret: false }, { key: "token", label: "Access token", secret: true }] },
  { id: "midtrans", name: "Midtrans", group: "Pembayaran", description: "Pembayaran masuk langsung ke akun Midtrans milik toko.", stage: "MVP", status: "mock", saved: {}, fields: [{ key: "merchantId", label: "Merchant ID", secret: false }, { key: "clientKey", label: "Client key", secret: false }, { key: "serverKey", label: "Server key", secret: true }] },
  { id: "instagram", name: "Instagram", group: "Kanal", description: "Direct message akun profesional. Memerlukan App Review dari Meta.", stage: "Versi 1.0", status: "planned", saved: {}, fields: [] },
  { id: "webchat", name: "Chat website", group: "Kanal", description: "Jendela chat untuk dipasang di situs toko.", stage: "Versi 1.0", status: "planned", saved: {}, fields: [] },
  { id: "xendit", name: "Xendit", group: "Pembayaran", description: "Pilihan payment gateway kedua.", stage: "Versi 1.0", status: "planned", saved: {}, fields: [] },
  { id: "courier", name: "Jasa pengiriman", group: "Pengiriman", description: "Tarif, pembuatan kiriman, dan pelacakan lewat API resmi kurir.", stage: "Versi 1.0", status: "planned", saved: {}, fields: [] },
  { id: "email", name: "Email", group: "Lainnya", description: "Undangan tim, invoice, dan ringkasan harian.", stage: "MVP", status: "mock", saved: {}, fields: [{ key: "from", label: "Alamat pengirim", secret: false }, { key: "apiKey", label: "API key", secret: true }] },
  { id: "marketplace", name: "Marketplace", group: "Lainnya", description: "Sinkronisasi stok lewat program mitra resmi.", stage: "Versi 2.0", status: "planned", saved: {}, fields: [] },
];

const step = (id: string, type: "trigger" | "condition" | "action", label: string) => ({ id, type, label });

export const WORKFLOWS: Omit<Workflow, "executions">[] = [
  { id: "w1", name: "Chat menjadi pesanan", description: "Alur utama dari pesan pertama sampai pesanan siap dikemas.", enabled: true, steps: [step("a", "trigger", "Pelanggan mengirim pesan"), step("b", "condition", "Produk tersedia"), step("c", "action", "Buat draf pesanan"), step("d", "condition", "Pelanggan menyetujui pesanan"), step("e", "action", "Kirim tautan pembayaran"), step("f", "condition", "Pembayaran terverifikasi"), step("g", "action", "Teruskan ke gudang")] },
  { id: "w2", name: "Lepas stok pesanan kedaluwarsa", description: "Membatalkan pesanan yang tidak dibayar dalam 24 jam.", enabled: true, steps: [step("a", "trigger", "Batas waktu bayar terlewati"), step("b", "condition", "Pesanan belum dibayar"), step("c", "action", "Batalkan pesanan dan lepas stok"), step("d", "action", "Kabari pelanggan")] },
  { id: "w3", name: "Peringatan stok menipis", description: "Memberi tahu gudang ketika stok mencapai batas minimum.", enabled: true, steps: [step("a", "trigger", "Stok berubah"), step("b", "condition", "Stok di bawah minimum"), step("c", "action", "Beri tahu petugas gudang")] },
  { id: "w4", name: "Ingatkan pesanan belum dibayar", description: "Satu pengingat, enam jam sebelum pesanan kedaluwarsa.", enabled: false, steps: [step("a", "trigger", "6 jam sebelum batas waktu bayar"), step("b", "condition", "Pesanan belum dibayar"), step("c", "action", "Kirim satu pengingat")] },
];
