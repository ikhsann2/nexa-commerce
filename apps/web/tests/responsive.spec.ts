import { expect, test, type Page } from "@playwright/test";
import { APP, PUBLIC, settled, signIn } from "./helpers";

const WIDTHS = [360, 390, 430, 768, 1024, 1440];

/** Elemen yang keluar dari layar, di luar wadah yang memang bisa digulir. */
function findOverflow() {
  const width = document.documentElement.clientWidth;
  const scrolls = (element: Element | null): boolean => {
    for (let node = element; node && node !== document.body; node = node.parentElement) {
      if (/(auto|scroll|hidden|clip)/.test(getComputedStyle(node).overflowX)) return true;
    }
    return false;
  };
  const offenders = [...document.querySelectorAll("body *")].filter((element) => {
    const box = element.getBoundingClientRect();
    return box.width > 0 && box.right > width + 1 && !scrolls(element.parentElement) && getComputedStyle(element).position !== "fixed";
  });
  return { page: document.documentElement.scrollWidth - width, offenders: offenders.slice(0, 4).map((element) => `${element.tagName}.${element.className}`.slice(0, 120)) };
}

/** Tombol dan isian utama harus nyaman disentuh. Tautan di dalam kalimat dikecualikan. */
function smallTargets() {
  return [...document.querySelectorAll<HTMLElement>("button, select, input:not([type=radio]):not([type=file]), nav a")]
    .filter((element) => {
      const box = element.getBoundingClientRect();
      const visible = box.width > 1 && box.height > 1 && getComputedStyle(element).visibility !== "hidden";
      return visible && element.getAttribute("role") !== "switch" && box.height < 30;
    })
    .map((element) => `${element.tagName} "${(element.getAttribute("aria-label") ?? element.textContent ?? "").trim().slice(0, 40)}" ${Math.round(element.getBoundingClientRect().height)}px`);
}

/** Teks yang keluar dari kotaknya sendiri lalu menimpa tetangganya. */
function spilledText() {
  return [...document.querySelectorAll<HTMLElement>("main span, main p, main dd, main td, main h1, main h2, main h3")]
    .filter((element) => element.childElementCount === 0 && element.clientWidth > 8 && element.scrollWidth > element.clientWidth + 2 && getComputedStyle(element).overflowX === "visible")
    .map((element) => `${element.textContent?.slice(0, 40)} (${element.scrollWidth} > ${element.clientWidth})`)
    .slice(0, 5);
}

async function check(page: Page, path: string, width: number) {
  await page.goto(path);
  await settled(page);
  const overflow = await page.evaluate(findOverflow);
  expect.soft(overflow, `${path} pada ${width}px`).toEqual({ page: 0, offenders: [] });
  expect.soft(await page.evaluate(spilledText), `teks meluap ${path} pada ${width}px`).toEqual([]);
  if (width < 768) expect.soft(await page.evaluate(smallTargets), `target sentuh ${path} pada ${width}px`).toEqual([]);
}

for (const width of WIDTHS) {
  test.describe(`lebar ${width}px`, () => {
    test.use({ viewport: { width, height: width < 768 ? 800 : 900 }, hasTouch: width < 1024 });
    test("website publik", async ({ page }) => {
      for (const path of PUBLIC) await check(page, path, width);
    });
    test("aplikasi", async ({ page }) => {
      await signIn(page);
      for (const path of APP) await check(page, path, width);
    });
  });
}

test("panel dan formulir muat di 360px", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await signIn(page);
  const panels: [string, string | null][] = [["/orders", "Buat pesanan"], ["/products", "Tambah produk"], ["/products", "Impor CSV"], ["/customers", "Tambah pelanggan"], ["/workflows", "Buat alur"], ["/team", "Undang anggota"], ["/integrations", "Atur WhatsApp Business"]];
  for (const [path, button] of panels) {
    await page.goto(path);
    await settled(page);
    await page.getByRole("button", { name: button!, exact: true }).first().click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await page.waitForTimeout(300);
    const box = (await dialog.boundingBox())!;
    expect.soft(box.x >= 0 && box.x + box.width <= 360 && box.y >= 0 && box.y + box.height <= 641, `${button}: ${JSON.stringify(box)}`).toBe(true);
    expect.soft(await dialog.evaluate((element) => [...element.querySelectorAll("*")].filter((node) => node.scrollWidth > node.clientWidth + 1 && /(auto|scroll)/.test(getComputedStyle(node).overflowX) && !node.matches("[role=region], .no-scrollbar, textarea, input")).map((node) => node.className)), `gulir mendatar di ${button}`).toEqual([]);
  }
});
