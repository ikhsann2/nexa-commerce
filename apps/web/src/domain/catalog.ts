import type { Product, ShippingZone, Variant } from "./types";

type StockFields = Pick<Variant, "onHand" | "reserved" | "safety">;

/** tersedia = stok fisik - ditahan - stok pengaman. Tidak pernah negatif di layar. */
export function available(variant: StockFields): number {
  return Math.max(0, variant.onHand - variant.reserved - variant.safety);
}

export function stockLevel(variant: StockFields & Pick<Variant, "min">): "out" | "low" | "ok" {
  const count = available(variant);
  if (count === 0) return "out";
  return count <= variant.min ? "low" : "ok";
}

export function promoActive(product: Pick<Product, "promo">, now = new Date()): boolean {
  return Boolean(product.promo && new Date(product.promo.until) > now);
}

/** Harga jual saat ini, dibulatkan ke ratusan rupiah terdekat. */
export function sellPrice(product: Pick<Product, "promo">, variant: Pick<Variant, "price">, now = new Date()): number {
  if (!product.promo || !promoActive(product, now)) return variant.price;
  return Math.round((variant.price * (100 - product.promo.percent)) / 10000) * 100;
}

export function variantLabel(variant: Pick<Variant, "color" | "size">): string {
  return variant.size ? `${variant.color}, ${variant.size}` : variant.color;
}

export function findZone(zones: ShippingZone[], city: string): ShippingZone | undefined {
  const target = city.trim().toLowerCase();
  if (!target) return undefined;
  return zones.find((zone) => zone.cities.some((name) => name.toLowerCase() === target));
}
