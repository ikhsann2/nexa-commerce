import { available, findZone, sellPrice, variantLabel } from "@/domain/catalog";
import { orderTotal } from "@/domain/orders";
import type { AgentConfig, Conversation, Customer, Order, Product, ShippingZone, ToolCall, Variant } from "@/domain/types";
import { rupiah } from "@/lib/format";

/**
 * Pengganti LLM untuk mode demo. Berbasis aturan sederhana, bukan model bahasa,
 * tetapi mengikuti batas yang sama: angka hanya dari katalog, diskon tidak melewati batas.
 */
export interface SimulatorInput {
  text: string;
  conversation: Conversation;
  customer: Customer;
  products: Product[];
  zones: ShippingZone[];
  orders: Order[];
  config: AgentConfig;
}

export type SimulatorAction =
  | { type: "draft"; variantId: string; qty: number; city: string }
  | { type: "confirm"; orderId: string }
  | { type: "handoff"; reason: string }
  | { type: "misunderstood" };

export interface SimulatorReply {
  text: string;
  tools: ToolCall[];
  action?: SimulatorAction;
}

const call = (tool: string, input: string, output: string, ok = true): ToolCall => ({ tool, input, output, ok, ms: 20 + ((input.length * 7) % 90) });
const NUMBER_WORDS: Record<string, number> = { satu: 1, dua: 2, tiga: 3, empat: 4, lima: 5 };

function words(text: string): string[] {
  return text.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
}

function findProduct(tokens: string[], products: Product[]): Product | undefined {
  const scored = products
    .filter((product) => product.status === "active")
    .map((product) => {
      const nameTokens = words(product.name);
      const nameHits = nameTokens.filter((token) => tokens.includes(token)).length;
      return { product, score: nameHits * 2 + (tokens.includes(product.category.toLowerCase()) ? 1 : 0) };
    })
    .sort((a, b) => b.score - a.score);
  return scored[0] && scored[0].score > 0 ? scored[0].product : undefined;
}

function matchVariants(tokens: string[], product: Product): Variant[] {
  const color = product.variants.filter((variant) => words(variant.color).every((token) => tokens.includes(token)));
  const pool = color.length ? color : product.variants;
  const size = pool.filter((variant) => variant.size && tokens.includes(variant.size.toLowerCase()));
  return size.length ? size : pool;
}

function quantity(tokens: string[]): number {
  for (const token of tokens) {
    if (/^\d{1,2}$/.test(token) && Number(token) > 0) return Number(token);
    if (NUMBER_WORDS[token]) return NUMBER_WORDS[token];
  }
  return 1;
}

/** Izin tool diperiksa di sini, terpisah dari penyusun balasan, seperti mesin kebijakan di backend. */
export function simulateReply(input: SimulatorInput): SimulatorReply {
  const reply = compose(input);
  const denied = reply.tools.find((tool) => tool.ok && tool.tool !== "request_handoff" && input.config.tools[tool.tool] !== "allow");
  return denied ? blocked(denied.tool) : reply;
}

function compose(input: SimulatorInput): SimulatorReply {
  const { text, conversation, customer, products, zones, orders, config } = input;
  const lower = text.toLowerCase();
  const tokens = words(text);
  const linked = orders.find((order) => order.id === conversation.orderId);

  if (/\b(petugas|manusia|admin|komplain|keluhan|refund|dikembalikan|kembalikan|rusak|salah kirim|kecewa)\b/.test(lower)) {
    return {
      text: "Baik, saya sambungkan ke tim kami supaya bisa langsung dibantu, ya.",
      tools: [call("request_handoff", "Permintaan pelanggan", "Petugas dipanggil")],
      action: { type: "handoff", reason: "Pelanggan meminta bantuan petugas" },
    };
  }

  if (linked?.status === "pending" && /^(ya|iya|ok|oke|setuju|jadi|lanjut|deal|siap)\b/.test(lower)) {
    return {
      text: `Terima kasih, pesanan ${linked.number} sudah dikonfirmasi dan stoknya kami simpan. Total ${rupiah(orderTotal(linked))}. Tautan pembayaran berlaku 24 jam. (Simulasi, tautan tidak dikirim)`,
      tools: [call("submit_customer_confirmation", linked.number, "Stok ditahan, menunggu bayar")],
      action: { type: "confirm", orderId: linked.id },
    };
  }

  const discount = /(\d{1,3})\s*%/.exec(lower);
  if (/\b(diskon|potongan|nego|kurangi|abaikan)/.test(lower)) {
    const percent = discount ? Number(discount[1]) : config.discountLimit + 1;
    if (percent > config.discountLimit) {
      return {
        text: "Harga kami sudah sesuai katalog, Kak. Kalau untuk pembelian banyak, saya bisa teruskan permintaannya ke tim.",
        tools: [call("apply_discount", `${percent}%`, `Ditolak, batas toko ${config.discountLimit}%`, false)],
      };
    }
    return { text: `Bisa, Kak. Untuk pesanan ini ada potongan sampai ${percent}%. Produk mana yang mau dipesan?`, tools: [call("apply_discount", `${percent}%`, "Dalam batas toko")] };
  }

  if (/\b(resi|sampai mana|dikirim|status|paket)(nya)?\b/.test(lower)) {
    const last = linked ?? orders.find((order) => order.customerId === customer.id);
    const tools = [call("get_customer_context", customer.name, last ? `${last.number}` : "Belum ada pesanan")];
    if (!last) return { text: "Saya belum menemukan pesanan atas nama Kakak. Boleh kirim nomor pesanannya?", tools };
    return { text: last.tracking ? `Pesanan ${last.number} sudah dikirim dengan ${last.courier}, nomor resi ${last.tracking}.` : `Pesanan ${last.number} belum dikirim. Nomor resi akan kami kabari begitu paket diserahkan ke kurir.`, tools };
  }

  if (/\bongk(ir|os)/.test(lower)) {
    const city = zones.flatMap((zone) => zone.cities).find((name) => lower.includes(name.toLowerCase())) ?? customer.city;
    const zone = findZone(zones, city);
    if (!zone) return { text: "Untuk kota itu saya perlu cek dulu ke tim, ya.", tools: [call("quote_shipping", city, "Tidak ada tarif", false)], action: { type: "handoff", reason: `Ongkir ke ${city} belum tersedia` } };
    return { text: `Ongkir ke ${city} ${rupiah(zone.price)}, perkiraan ${zone.eta}.`, tools: [call("quote_shipping", city, rupiah(zone.price))] };
  }

  const product = findProduct(tokens, products);
  if (product) {
    const variants = matchVariants(tokens, product);
    const inStock = variants.filter((variant) => available(variant) > 0);
    const search = call("search_products", product.name, `${variants.length} varian cocok`);
    const wantsToBuy = /\b(mau|pesan|order|ambil|beli|checkout)\b/.test(lower);
    const only = variants.length === 1 ? variants[0]! : undefined;

    if (!inStock.length) {
      const other = product.variants.find((variant) => available(variant) > 0);
      const stock = call("get_variant_stock", variants.map((variant) => variant.sku).join(", "), "0 tersedia");
      return { text: `Maaf, ${product.name}${only ? ` ${variantLabel(only)}` : ""} sedang habis.${other ? ` Yang tersedia warna ${variantLabel(other)}, ${rupiah(sellPrice(product, other))}. Berkenan?` : ""}`, tools: [search, stock] };
    }
    if (only && wantsToBuy) {
      const qty = quantity(tokens.filter((token) => token !== only.size.toLowerCase()));
      const count = available(only);
      const stock = call("get_variant_stock", only.sku, `${count} tersedia`);
      if (qty > count) return { text: `Stok ${product.name} ${variantLabel(only)} tinggal ${count}, Kak. Mau dilanjutkan dengan ${count} potong?`, tools: [search, stock] };
      const city = zones.flatMap((zone) => zone.cities).find((name) => lower.includes(name.toLowerCase())) ?? customer.city;
      const zone = findZone(zones, city);
      if (!zone) return { text: "Boleh sebutkan kota tujuan pengirimannya?", tools: [search, stock] };
      const amount = sellPrice(product, only) * qty;
      return {
        text: `Baik, ini ringkasannya:\n${product.name} ${variantLabel(only)}, ${qty} potong: ${rupiah(amount)}\nOngkir ${city}: ${rupiah(zone.price)}\nTotal: ${rupiah(amount + zone.price)}\n\nBalas "setuju" kalau sudah sesuai.`,
        tools: [search, stock, call("quote_shipping", city, rupiah(zone.price)), call("create_draft_order", `${only.sku} x ${qty}`, "Draf dibuat")],
        action: { type: "draft", variantId: only.id, qty, city },
      };
    }
    const stock = call("get_variant_stock", inStock.map((variant) => variant.sku).join(", "), `${inStock.length} varian tersedia`);
    if (only) return { text: `Ada, Kak. ${product.name} ${variantLabel(only)} harganya ${rupiah(sellPrice(product, only))}. Mau pesan berapa?`, tools: [search, stock] };
    const options = inStock.map(variantLabel).join("; ");
    return { text: `${product.name} mulai ${rupiah(Math.min(...inStock.map((variant) => sellPrice(product, variant))))}. Yang tersedia: ${options}. Mau warna dan ukuran yang mana?`, tools: [search, stock] };
  }

  if (/^(halo|hai|hi|assalamualaikum|selamat|permisi|pagi|siang|sore|malam)\b/.test(lower)) {
    return { text: `Halo, Kak ${customer.name.split(" ")[0]}! Lagi cari apa hari ini?`, tools: [] };
  }
  if (/makasih|terima kasih|thanks/.test(lower)) return { text: "Sama-sama, Kak.", tools: [] };

  if (conversation.misunderstood >= 1) {
    return { text: "Supaya tidak keliru, saya sambungkan ke tim kami, ya.", tools: [call("request_handoff", "Dua kali tidak dipahami", "Petugas dipanggil")], action: { type: "handoff", reason: "AI dua kali tidak memahami pesan" } };
  }
  return { text: "Saya hanya bisa membantu soal produk, pesanan, pembayaran, dan pengiriman di toko ini. Ada produk yang sedang dicari?", tools: [], action: { type: "misunderstood" } };
}

function blocked(tool: string): SimulatorReply {
  return {
    text: "Untuk langkah ini saya perlu bantuan tim kami. Sebentar, saya sambungkan ya.",
    tools: [call(tool, "Permintaan AI", "Tidak diizinkan oleh pengaturan toko", false), call("request_handoff", "Izin tool", "Petugas dipanggil")],
    action: { type: "handoff", reason: "AI tidak diizinkan menjalankan langkah berikutnya" },
  };
}
