import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { APP, PUBLIC, settled, signIn } from "./helpers";

async function audit(page: Page, path: string) {
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect.soft(violations.map((item) => `${item.id}: ${item.nodes.slice(0, 3).map((node) => node.target.join(" ")).join(" | ")}`), path).toEqual([]);
}

for (const width of [390, 1440]) {
  test(`WCAG AA pada ${width}px`, async ({ page }) => {
    test.setTimeout(240_000);
    await page.setViewportSize({ width, height: 850 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    for (const path of PUBLIC) { await page.goto(path); await settled(page); await audit(page, path); }
    await signIn(page);
    for (const path of APP) { await page.goto(path); await settled(page); await audit(page, path); }
    await page.goto("/orders");
    await page.getByRole("button", { name: /^Buka NX-|NX-/ }).first().click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await audit(page, "detail pesanan");
  });
}
