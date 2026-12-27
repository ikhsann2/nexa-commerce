import { expect, test, type Page } from "@playwright/test";
import { settled, signIn } from "./helpers";

const errors: string[] = [];
test.beforeEach(async ({ page }) => {
  errors.length = 0;
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
  await signIn(page);
});
test.afterEach(() => expect(errors).toEqual([]));

const say = async (page: Page, text: string) => {
  const form = page.getByRole("textbox", { name: "Pesan pelanggan" });
  if (!(await form.isVisible())) await page.getByRole("button", { name: "Balas sebagai pelanggan" }).click();
  await form.fill(text);
  await form.press("Enter");
  await expect(page.getByText("AI sedang menyiapkan balasan")).toBeVisible();
  await expect(page.getByText("AI sedang menyiapkan balasan")).toBeHidden();
};
const toast = (page: Page, text: string | RegExp) => expect(page.locator("[data-sonner-toast]").filter({ hasText: text }).first()).toBeVisible();

test("SC-1: dari chat sampai pesanan selesai", async ({ page }) => {
  await page.goto("/inbox?id=k1");
  await say(page, "mau Kulot Hana hitam L 2");
  await expect(page.getByRole("log").getByText(/Kulot Hana Hitam, L, 2 potong/)).toBeVisible();
  await say(page, "setuju");
  const link = page.getByRole("complementary", { name: "Informasi pelanggan" }).getByRole("link", { name: /NX-.*Menunggu bayar/ }).first();
  await link.click();
  const detail = page.getByRole("dialog");
  await detail.getByRole("button", { name: "Lunas" }).click();
  await detail.getByRole("button", { name: "Mulai kemas" }).click();
  await detail.getByRole("button", { name: "Masukkan resi" }).click();
  await page.getByRole("button", { name: "Simpan resi" }).click();
  await expect(page.getByText("Isi nomor resi, minimal 6 huruf atau angka.")).toBeVisible();
  await page.getByLabel("Nomor resi").fill("DEMO778899");
  await page.getByRole("button", { name: "Simpan resi" }).click();
  await detail.getByRole("button", { name: "Tandai diterima" }).click();
  await expect(detail.getByText("Ditandai diterima pelanggan")).toBeVisible();
  await page.reload();
  await expect(page.getByRole("dialog").getByText("Ditandai diterima pelanggan")).toBeVisible();
});

test("petugas mengambil alih, membalas, lalu mengembalikan ke AI", async ({ page }) => {
  await page.goto("/inbox?id=k2");
  await page.getByRole("button", { name: "Ambil alih" }).click();
  await page.getByRole("textbox", { name: "Balas Fitri" }).fill("Halo Kak, saya bantu ya");
  await page.getByRole("button", { name: "Kirim", exact: true }).click();
  await expect(page.getByRole("log").getByText("Halo Kak, saya bantu ya")).toBeVisible();
  await page.getByRole("button", { name: "Serahkan ke AI" }).click();
  await expect(page.getByText("AI membalas otomatis")).toBeVisible();
});

test("saran AI bisa diubah sebelum dikirim", async ({ page }) => {
  await page.goto("/inbox?id=k7");
  await page.getByRole("textbox", { name: "Isi saran balasan" }).fill("Ukuran L cocok, Kak.");
  await page.getByRole("button", { name: "Kirim", exact: true }).click();
  await expect(page.getByRole("log").getByText("Ukuran L cocok, Kak.")).toBeVisible();
});

test("menambah produk dan langsung bisa dijual AI", async ({ page }) => {
  await page.goto("/products");
  await page.getByRole("button", { name: "Tambah produk" }).click();
  await page.getByRole("button", { name: "Simpan produk" }).click();
  await expect(page.getByText("Nama produk minimal 3 huruf.")).toBeVisible();
  await page.getByLabel("Nama produk").fill("Pashmina Kirana");
  await page.getByLabel("Kategori", { exact: true }).last().fill("Hijab");
  await page.getByLabel("Warna", { exact: true }).fill("Terakota");
  await page.getByLabel("SKU", { exact: true }).fill("PAS-TR");
  await page.getByLabel("Harga (Rp)").fill("89000");
  await page.getByLabel("Stok awal").fill("12");
  await page.getByRole("button", { name: "Simpan produk" }).click();
  await toast(page, "Produk ditambahkan");
  await page.goto("/inbox?id=k1");
  await say(page, "pashmina kirana ada?");
  await expect(page.getByRole("log").getByText(/Pashmina Kirana Terakota harganya Rp89.000/)).toBeVisible();
});

test("impor CSV melaporkan baris salah", async ({ page }) => {
  await page.goto("/products");
  await page.getByRole("button", { name: "Impor CSV" }).click();
  await page.locator("input[type=file]").setInputFiles({ name: "katalog.csv", mimeType: "text/csv", buffer: Buffer.from("nama;kategori;sku;warna;ukuran;harga;stok\nRok Plisket;Rok;ROK-HT;Hitam;;155000;9\nSalah;Rok;ROK-X;Hitam;;gratis;1\nGamis Aira;Gamis;AIR-NV-M;Navy;M;295000;1") });
  await expect(page.getByText('Baris 3: Harga "gratis" tidak valid.')).toBeVisible();
  await page.getByRole("button", { name: "Impor 2 baris" }).click();
  await toast(page, "1 varian baru, 1 harga diperbarui");
});

test("stok, tarif, dan pembayaran bermasalah", async ({ page }) => {
  await page.goto("/inventory?id=saf-pt");
  await page.getByLabel("Jumlah").fill("5");
  await page.getByRole("button", { name: /Simpan, stok fisik jadi/ }).click();
  await toast(page, "Stok diperbarui");
  await page.goto("/shipping?tab=tarif");
  await page.getByRole("button", { name: "Ubah tarif Bandung Raya" }).click();
  await page.getByLabel("Ongkir (Rp)").fill("12000");
  await page.getByRole("button", { name: "Simpan tarif" }).click();
  await expect(page.getByText("Rp12.000")).toBeVisible();
  await page.goto("/payments?status=exception");
  await page.locator("tbody tr").first().click();
  await page.getByLabel("Catatan").fill("Selisih diterima toko");
  await page.getByRole("dialog").getByRole("button", { name: /tandai lunas|sudah dikembalikan/ }).click();
  await expect(page.locator("tbody tr")).toHaveCount(1);
});

test("refund butuh persetujuan dan mengubah pesanan", async ({ page }) => {
  await page.goto("/agents?tab=persetujuan");
  await page.getByRole("button", { name: "Setujui" }).first().click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Setujui" }).click();
  await toast(page, "Permintaan disetujui");
  await page.goto("/orders?status=refunded");
  await expect(page.getByText("Fitri Handayani").first()).toBeVisible();
});

test("aturan AI, tombol henti, dan alur kerja", async ({ page }) => {
  await page.goto("/agents?tab=aturan");
  await page.getByRole("radio", { name: /Mode Saran/ }).check();
  await page.getByRole("button", { name: "Simpan aturan" }).click();
  await toast(page, "Aturan AI disimpan");
  await expect(page.getByText("Versi 8 sedang dipakai")).toBeVisible();
  await page.getByRole("button", { name: "Hentikan AI" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Hentikan AI" }).click();
  await expect(page.getByText("AI sedang dihentikan")).toBeVisible();
  await page.goto("/workflows");
  await page.getByRole("button", { name: "Buat alur" }).click();
  await page.getByLabel("Nama alur").fill("Sapa pelanggan");
  await page.getByRole("button", { name: "Tambah syarat" }).click();
  await page.getByRole("button", { name: "Simpan alur" }).click();
  await expect(page.getByRole("heading", { name: "Sapa pelanggan" })).toBeVisible();
  await page.getByRole("button", { name: "Uji coba" }).click();
  await toast(page, "Uji coba selesai");
});

test("peran gudang tidak melihat pendapatan", async ({ page }) => {
  await page.getByRole("button", { name: /^Akun / }).click();
  await page.getByRole("menuitem", { name: "Gudang" }).click();
  await expect(page.getByText("Halaman ini di luar akses peran Anda")).toBeVisible();
  const nav = page.getByRole("navigation", { name: "Navigasi utama" });
  await expect(nav.getByRole("link", { name: "Stok" })).toBeVisible();
  await expect(nav.getByRole("link", { name: "Inbox" })).toHaveCount(0);
});

test("angka dashboard sama dengan laporan", async ({ page }) => {
  await page.goto("/dashboard?rentang=7");
  const revenue = await page.locator("figcaption p").first().innerText();
  await page.goto("/reports?jenis=penjualan&rentang=7");
  await expect(page.getByText(new RegExp(revenue.replaceAll(".", "\\.")))).toBeVisible();
  const [file] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Unduh CSV" }).click()]);
  expect(file.suggestedFilename()).toMatch(/^laporan-penjualan-.*\.csv$/);
});

test("pencarian, tim, integrasi, pengaturan, dan langganan", async ({ page }) => {
  await page.keyboard.press("Control+k");
  await page.getByPlaceholder(/Nomor pesanan/).fill("Nadia Putri 0812");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog", { name: "Nadia Putri" })).toBeVisible();
  await page.goto("/team");
  await page.getByRole("button", { name: "Undang anggota" }).click();
  await page.getByLabel("Nama", { exact: true }).fill("Tono Wijaya");
  await page.getByLabel("Email").fill("tono@rumahsafa.example");
  await page.getByRole("button", { name: "Undang", exact: true }).click();
  await expect(page.getByText("tono@rumahsafa.example")).toBeVisible();
  await page.goto("/integrations");
  await page.getByRole("button", { name: "Atur Midtrans" }).click();
  await page.getByLabel("Merchant ID").fill("contoh");
  await page.getByLabel("Client key").fill("contoh");
  await page.getByLabel("Server key").fill("contoh-1234");
  await page.getByRole("button", { name: "Simpan kredensial" }).click();
  await expect(page.getByText("••••1234")).toBeVisible();
  await page.goto("/settings");
  await page.getByLabel("Nama toko").fill("Toko Uji");
  await page.getByRole("button", { name: "Simpan profil toko" }).click();
  await expect(page.getByRole("button", { name: /^Akun / }).first()).toContainText("Toko Uji");
  await page.goto("/subscription");
  await page.getByRole("button", { name: "Pindah ke Skala" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Pindah ke Skala" }).click();
  await expect(page.getByText("642 dari 5.000")).toBeVisible();
});

test("semua menu desktop dan ponsel membuka halamannya", async ({ page }) => {
  const nav = page.getByRole("navigation", { name: "Navigasi utama" });
  const labels = (await nav.getByRole("link").evaluateAll((links) => links.map((link) => link.getAttribute("title")!)));
  expect(labels).toHaveLength(16);
  for (const label of labels) {
    await nav.getByRole("link", { name: label }).first().click();
    await expect(page.getByRole("heading", { level: 1, name: label })).toBeAttached();
  }
  await page.setViewportSize({ width: 390, height: 800 });
  for (const label of labels) {
    await page.getByRole("button", { name: "Lainnya" }).click();
    await page.getByRole("dialog").getByRole("link", { name: label }).first().click();
    await expect(page.getByRole("heading", { level: 1, name: label })).toBeAttached();
    await expect(page.getByRole("dialog")).toHaveCount(0);
  }
});

test("gangguan server menampilkan jalan keluar", async ({ page }) => {
  await page.getByRole("button", { name: "Data demo" }).click();
  await page.getByRole("menuitem", { name: "Simulasikan gangguan server" }).click();
  await expect(page.getByText("Data belum bisa dimuat")).toBeVisible();
  await page.getByRole("button", { name: "Gangguan" }).click();
  await page.getByRole("menuitem", { name: "Akhiri simulasi gangguan" }).click();
  await settled(page);
  await expect(page.getByRole("heading", { name: "Pendapatan" })).toBeVisible();
});

test("website: demo jejak, FAQ, daftar, dan kontak", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("group", { name: "Pilih tahap" }).getByRole("button", { name: "Bayar" }).click();
  await expect(page.getByText("Pemeriksaan pembayaran")).toBeVisible();
  await page.getByText("Uang pembeli masuk ke mana?").click();
  await expect(page.getByText(/Nexa tidak menampung dana\./)).toBeVisible();
  await page.goto("/contact");
  await page.getByRole("button", { name: "Periksa pesan" }).click();
  await expect(page.getByText("Nama minimal 3 huruf.")).toBeVisible();
  await page.goto("/register");
  await page.getByLabel("Nama lengkap").fill("Budi Santoso");
  await page.getByLabel("Email").fill("budi@contoh.example");
  await page.getByLabel("Kata sandi", { exact: true }).fill("sandi-contoh-1");
  await page.getByRole("button", { name: "Lanjut" }).click();
  await page.getByLabel("Nama toko").fill("Toko Budi");
  await page.getByRole("button", { name: "Buka toko demo" }).click();
  await expect(page.getByRole("button", { name: /^Akun Budi/ }).first()).toBeVisible();
});
