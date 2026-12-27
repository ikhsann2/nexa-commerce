import { expect, type Page } from "@playwright/test";

export const PUBLIC = ["/", "/features", "/pricing", "/about", "/contact", "/privacy", "/terms", "/login", "/register", "/forgot-password"];
export const APP = [
  "/dashboard", "/inbox", "/inbox?id=k1", "/inbox?id=k7", "/orders", "/payments", "/shipping", "/shipping?tab=tarif", "/products", "/inventory", "/inventory?tab=riwayat",
  "/customers", "/agents", "/agents?tab=persetujuan", "/agents?tab=riwayat", "/agents?tab=aturan", "/agents?tab=pemakaian", "/workflows", "/analytics", "/reports?jenis=pesanan",
  "/team", "/integrations", "/settings", "/settings?tab=notifikasi", "/settings?tab=audit", "/subscription",
];

export async function signIn(page: Page): Promise<void> {
  await page.goto("/login");
  await page.getByRole("button", { name: "Buka toko contoh" }).click();
  await expect(page.getByRole("heading", { name: "Ringkasan" })).toBeVisible();
}

/** Menunggu data tampil, bukan sekadar halaman terbuka. */
export async function settled(page: Page): Promise<void> {
  await page.waitForLoadState("load");
  await expect(page.locator("[role=status][aria-label^=Mem]")).toHaveCount(0);
  await expect(page.locator("main")).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}
