import { describe, expect, it } from "vitest";
import { available, findZone, sellPrice, stockLevel } from "./catalog";
import { customerStats, DAY, lastDays, previousRange, daysIn, percentChange } from "./metrics";
import { canTransition, ORDER_STATUSES, orderTotal, trailProgress } from "./orders";
import { can, MATRIX, ROLES, type Area } from "./permissions";
import type { Order, OrderStatus } from "./types";

describe("status pesanan (FR-ORD-03)", () => {
  const legal = new Set([
    "pending>awaiting_payment", "pending>cancelled", "awaiting_payment>paid", "awaiting_payment>cancelled", "paid>processing", "paid>refunded",
    "processing>shipped", "processing>refunded", "shipped>completed", "shipped>refunded", "completed>refunded",
  ]);
  it.each(ORDER_STATUSES.flatMap((from) => ORDER_STATUSES.map((to): [OrderStatus, OrderStatus] => [from, to])))("%s ke %s", (from, to) => {
    expect(canTransition(from, to)).toBe(legal.has(`${from}>${to}`));
  });
  it("jejak bergerak maju sepanjang alur normal", () => {
    const steps = (["pending", "awaiting_payment", "paid", "shipped", "completed"] as const).map(trailProgress);
    expect(steps).toEqual([1, 2, 3, 4, 5]);
  });
  it("menghitung total dengan diskon dan ongkir", () => {
    expect(orderTotal({ items: [{ variantId: "a", productName: "", variantLabel: "", sku: "", qty: 2, price: 289000 }], discount: 8000, shippingCost: 10000 })).toBe(580000);
  });
});

describe("stok dan harga", () => {
  it("tersedia dikurangi yang ditahan dan pengaman, tidak pernah negatif", () => {
    expect(available({ onHand: 9, reserved: 2, safety: 1 })).toBe(6);
    expect(available({ onHand: 1, reserved: 1, safety: 1 })).toBe(0);
  });
  it("stok pengaman dianggap habis (FR-INV-05)", () => expect(stockLevel({ onHand: 2, reserved: 0, safety: 2, min: 3 })).toBe("out"));
  it("promo hanya berlaku dalam rentangnya (FR-PRD-03)", () => {
    const now = new Date("2026-12-27T10:00:00");
    const promo = { percent: 12, until: "2026-12-28T00:00:00" };
    expect(sellPrice({ promo }, { price: 319000 }, now)).toBe(280700);
    expect(sellPrice({ promo }, { price: 319000 }, new Date("2026-12-29T00:00:00"))).toBe(319000);
  });
  it("kota tanpa tarif tidak ditebak (FR-SHP-02)", () => {
    const zones = [{ id: "z", name: "Bandung", cities: ["Bandung"], price: 1, eta: "" }];
    expect(findZone(zones, " bandung ")?.id).toBe("z");
    expect(findZone(zones, "Sorong")).toBeUndefined();
    expect(findZone(zones, "")).toBeUndefined();
  });
});

describe("hak akses (FR-SET-01)", () => {
  it.each(Object.keys(MATRIX) as Area[])("pemilik selalu bisa membuka %s", (area) => expect(can("owner", area)).toBe(true));
  it("gudang tidak melihat pendapatan, chat, atau pelanggan", () => {
    for (const area of ["dashboard", "inbox", "customers", "payments"] as const) expect(can("warehouse", area)).toBe(false);
  });
  it("hanya pemilik dan supervisor yang menyetujui dan mengonfirmasi transfer", () => {
    for (const area of ["approvals", "confirm_transfer"] as const) expect(ROLES.filter((role) => can(role, area, "manage"))).toEqual(["owner", "supervisor"]);
  });
  it("CS boleh mengajukan refund tetapi tidak mengelolanya", () => {
    expect(can("cs", "refund", "request")).toBe(true);
    expect(can("cs", "refund", "manage")).toBe(false);
  });
});

describe("metrik", () => {
  it("rentang pembanding sama panjang dan tidak tumpang tindih", () => {
    const range = lastDays(30, new Date("2026-12-27T14:00:00"));
    const previous = previousRange(range);
    expect(daysIn(range)).toBe(30);
    expect(daysIn(previous)).toBe(30);
    expect(previous.to.getTime()).toBe(range.from.getTime() - 1);
  });
  it("tanpa pembanding tidak menampilkan persen", () => expect(percentChange(10, 0)).toBeNull());
  it("mengelompokkan pelanggan dari jarak pembelian terakhir", () => {
    const now = new Date("2026-12-27T14:00:00");
    const order = (days: number) => ({ customerId: "c", status: "completed", items: [], discount: 0, shippingCost: 0, createdAt: "", paidAt: new Date(now.getTime() - days * DAY).toISOString() }) as unknown as Order;
    const segment = (...days: number[]) => customerStats({ id: "c" }, days.map(order), now).segment;
    expect([segment(), segment(3), segment(3, 9), segment(30, 50), segment(60), segment(1, 2, 3, 4, 5, 6)]).toEqual(["calon", "baru", "aktif", "mulai_pergi", "tidak_aktif", "setia"]);
  });
});
