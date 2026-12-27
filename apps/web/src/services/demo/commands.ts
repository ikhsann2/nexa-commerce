import { available, findZone, sellPrice, variantLabel } from "@/domain/catalog";
import { DAY } from "@/domain/metrics";
import { canTransition, orderTotal, STATUS_LABEL, subtotal } from "@/domain/orders";
import { AREA_LABEL, can, ROLE_LABEL, type Access, type Area } from "@/domain/permissions";
import type { Actor, Conversation, Order, OrderStatus, Payment, Role, StockMovement, Variant } from "@/domain/types";
import { rupiah } from "@/lib/format";
import { DomainError, type CommandInput, type CommandName, type CommandResult, type Commands } from "../contracts";
import { simulateReply } from "./agent-simulator";
import type { Db } from "./seed";

const SYSTEM: Actor = { type: "system", name: "Sistem" };
const AI: Actor = { type: "ai", name: "Sales Agent" };

interface Context {
  db: Db;
  actor: Actor;
  role: Role;
}

type Handler<K extends CommandName> = (context: Context, input: CommandInput<K>) => CommandResult<K>;
interface Definition<K extends CommandName> {
  needs?: [area: Area, access: Access];
  handle: Handler<K>;
}

const isoNow = () => new Date().toISOString();

function uid(db: Db, prefix: string): string {
  db.sequence += 1;
  return `${prefix}${db.sequence}`;
}

function find<T extends { id: string }>(list: T[], id: string, label: string): T {
  const item = list.find((entry) => entry.id === id);
  if (!item) throw new DomainError(`${label} tidak ditemukan. Muat ulang halaman lalu coba lagi.`);
  return item;
}

function audit(db: Db, actor: Actor, area: string, text: string): void {
  db.audit.unshift({ id: uid(db, "a"), at: isoNow(), actor, area, text });
  db.audit.length = Math.min(db.audit.length, 400);
}

function findVariant(db: Db, variantId: string): { variant: Variant; name: string } {
  for (const product of db.products) {
    const variant = product.variants.find((entry) => entry.id === variantId);
    if (variant) return { variant, name: `${product.name} ${variantLabel(variant)}` };
  }
  throw new DomainError("Varian tidak ditemukan.");
}

function move(db: Db, variantId: string, kind: StockMovement["kind"], qty: number, source: string, actor: Actor): void {
  db.movements.unshift({ id: uid(db, "s"), variantId, at: isoNow(), kind, qty, source, actor });
}

/** Seluruh item diperiksa sebelum satu pun diubah, sehingga reservasi tidak pernah setengah jadi. */
function reserveStock(db: Db, order: Order): void {
  const lines = order.items.map((item) => ({ item, ...findVariant(db, item.variantId) }));
  for (const { item, variant, name } of lines) {
    if (available(variant) < item.qty) throw new DomainError(`Stok ${name} tinggal ${available(variant)}, sedangkan pesanan ini butuh ${item.qty}.`);
  }
  for (const { item, variant } of lines) {
    variant.reserved += item.qty;
    move(db, variant.id, "reserve", item.qty, order.number, SYSTEM);
  }
}

function releaseStock(db: Db, order: Order): void {
  for (const item of order.items) {
    const { variant } = findVariant(db, item.variantId);
    variant.reserved = Math.max(0, variant.reserved - item.qty);
    move(db, variant.id, "release", item.qty, order.number, SYSTEM);
  }
}

/** Satu-satunya jalan mengubah status pesanan. */
function transition(db: Db, order: Order, to: OrderStatus, actor: Actor, text: string): void {
  if (!canTransition(order.status, to)) {
    throw new DomainError(`Pesanan ${order.number} berstatus "${STATUS_LABEL[order.status]}" dan tidak bisa menjadi "${STATUS_LABEL[to]}".`);
  }
  const from = order.status;
  if (to === "awaiting_payment") {
    reserveStock(db, order);
    order.expiresAt = new Date(Date.now() + DAY).toISOString();
    db.payments.unshift({
      id: uid(db, "p"), orderId: order.id, method: order.paymentMethod, amount: orderTotal(order), status: "pending",
      reference: `DEMO-${order.paymentMethod === "gateway" ? "MT" : "TF"}-${order.number.slice(3)}`, createdAt: isoNow(),
    });
  }
  if (to === "cancelled" && from === "awaiting_payment") releaseStock(db, order);
  if (to === "refunded" && (from === "paid" || from === "processing")) releaseStock(db, order);
  if (to === "shipped") {
    for (const item of order.items) {
      const { variant } = findVariant(db, item.variantId);
      variant.reserved = Math.max(0, variant.reserved - item.qty);
      variant.onHand = Math.max(0, variant.onHand - item.qty);
      move(db, variant.id, "out", -item.qty, order.number, actor);
    }
  }
  if (to === "paid") order.paidAt = isoNow();
  order.status = to;
  order.history.push({ id: uid(db, "e"), at: isoNow(), actor, text, from, to });
  audit(db, actor, "Pesanan", `${order.number}: ${text}`);

  const payment = db.payments.find((entry) => entry.orderId === order.id);
  if (payment && payment.status !== "exception") {
    if (to === "cancelled") payment.status = "cancelled";
    if (to === "refunded") payment.status = "refunded";
  }
}

function markPaid(db: Db, order: Order, payment: Payment, actor: Actor, text: string): void {
  // Pemberitahuan yang sama boleh datang berkali-kali; hanya yang pertama mengubah data.
  if (payment.status === "paid") return;
  transition(db, order, "paid", actor, text);
  payment.status = "paid";
  payment.paidAt = isoNow();
  payment.confirmedBy = actor;
  notifyChat(db, order, `Pembayaran pesanan ${order.number} sudah kami terima. Pesanan segera dikemas.`);
}

function notifyChat(db: Db, order: Order, text: string): void {
  const conversation = db.conversations.find((entry) => entry.orderId === order.id);
  conversation?.messages.push({ id: uid(db, "msg"), at: isoNow(), from: "system", text });
}

function createOrder(db: Db, actor: Actor, input: CommandInput<"order.create">): Order {
  const customer = find(db.customers, input.customerId, "Pelanggan");
  const zone = findZone(db.zones, input.city);
  if (!zone) throw new DomainError(`Belum ada tarif ongkir untuk ${input.city}. Tambahkan tarif di halaman Pengiriman.`);
  if (!input.items.length) throw new DomainError("Pilih sedikitnya satu produk.");
  const items = input.items.map(({ variantId, qty }) => {
    const { variant } = findVariant(db, variantId);
    const product = db.products.find((entry) => entry.variants.includes(variant))!;
    if (available(variant) < qty) throw new DomainError(`Stok ${product.name} ${variantLabel(variant)} tinggal ${available(variant)}.`);
    return { variantId, productName: product.name, variantLabel: variantLabel(variant), sku: variant.sku, qty, price: sellPrice(product, variant) };
  });
  if (input.discount > subtotal(items)) throw new DomainError("Diskon tidak boleh melebihi harga barang.");
  const id = uid(db, "o");
  const order: Order = {
    id, number: `NX-${db.sequence}`, customerId: customer.id, channel: input.channel, status: "pending", items,
    discount: input.discount, shippingCost: zone.price, zoneId: zone.id, address: input.address, city: input.city,
    paymentMethod: input.paymentMethod, createdBy: actor, createdAt: isoNow(),
    history: [{ id: `${id}-0`, at: isoNow(), actor, text: "Draf pesanan dibuat", to: "pending" }],
  };
  db.orders.unshift(order);
  audit(db, actor, "Pesanan", `${order.number}: Draf pesanan dibuat`);
  return order;
}

function assertCanWrite(conversation: Conversation, actor: Actor): void {
  if (conversation.state === "human" && conversation.assignee !== actor.name) {
    throw new DomainError(`Percakapan ini sedang ditangani ${conversation.assignee}.`);
  }
}

const definitions: { [K in CommandName]: Definition<K> } = {
  "session.signIn": {
    handle: ({ db }, input) => {
      db.session = { signedIn: true, role: input.role ?? "owner" };
      if (input.storeName) db.settings.storeName = input.storeName;
      if (input.accountEmail) db.settings.accountEmail = input.accountEmail;
      if (input.accountName) {
        db.settings.accountName = input.accountName;
        db.members.find((member) => member.role === "owner")!.name = input.accountName;
      }
    },
  },
  "session.signOut": { handle: ({ db }) => void (db.session.signedIn = false) },
  "session.role": { handle: ({ db }, { role }) => void (db.session.role = role) },

  "order.create": {
    needs: ["orders", "manage"],
    handle: ({ db, actor, role }, input) => {
      const amount = input.items.reduce((sum, { variantId, qty }) => {
        const { variant } = findVariant(db, variantId);
        return sum + sellPrice(db.products.find((entry) => entry.variants.includes(variant))!, variant) * qty;
      }, 0);
      const limit = db.agentConfig.discountLimit;
      if (input.discount > (amount * limit) / 100 && !can(role, "approvals", "manage")) {
        throw new DomainError(`Diskon di atas ${limit}% hanya bisa diberikan Pemilik atau Supervisor.`);
      }
      const order = createOrder(db, actor, input);
      const conversation = input.conversationId && db.conversations.find((entry) => entry.id === input.conversationId);
      if (conversation) conversation.orderId = order.id;
      return { id: order.id, number: order.number };
    },
  },
  "order.transition": {
    handle: ({ db, actor, role }, { id, to }) => {
      const order = find(db.orders, id, "Pesanan");
      const warehouse = to === "processing" || to === "completed";
      if (!can(role, warehouse ? "shipping" : "orders", "manage")) throw new DomainError(`Peran ${ROLE_LABEL[role]} tidak dapat melakukan ini.`);
      if (to === "paid" || to === "refunded" || to === "shipped") throw new DomainError("Perubahan ini harus lewat pembayaran, persetujuan, atau pengiriman.");
      const text: Partial<Record<OrderStatus, string>> = {
        awaiting_payment: "Dikonfirmasi, stok ditahan",
        processing: "Mulai dikemas",
        completed: "Ditandai diterima pelanggan",
        cancelled: "Pesanan dibatalkan",
      };
      transition(db, order, to, actor, text[to] ?? STATUS_LABEL[to]);
    },
  },
  "order.ship": {
    needs: ["shipping", "manage"],
    handle: ({ db, actor }, { id, courier, tracking }) => {
      const order = find(db.orders, id, "Pesanan");
      if (!tracking.trim()) throw new DomainError("Nomor resi wajib diisi.");
      transition(db, order, "shipped", actor, `Dikirim dengan ${courier}, resi ${tracking.trim()}`);
      order.courier = courier;
      order.tracking = tracking.trim();
      notifyChat(db, order, `Pesanan ${order.number} dikirim dengan ${courier}, resi ${order.tracking}.`);
    },
  },
  "refund.request": {
    needs: ["refund", "request"],
    handle: ({ db, actor }, { orderId, reason }) => {
      const order = find(db.orders, orderId, "Pesanan");
      if (!canTransition(order.status, "refunded")) throw new DomainError("Pesanan ini belum dibayar atau dananya sudah dikembalikan.");
      if (db.approvals.some((entry) => entry.orderId === orderId && entry.kind === "refund" && entry.status === "waiting")) throw new DomainError("Refund untuk pesanan ini sudah diajukan dan menunggu keputusan.");
      const customer = find(db.customers, order.customerId, "Pelanggan");
      db.approvals.unshift({ id: uid(db, "ap"), kind: "refund", title: `Refund ${order.number}, ${customer.name}`, reason, amount: orderTotal(order), orderId, requestedBy: actor, requestedAt: isoNow(), status: "waiting" });
      audit(db, actor, "Persetujuan", `Refund ${order.number} diajukan`);
    },
  },

  "payment.confirmTransfer": {
    needs: ["confirm_transfer", "manage"],
    handle: ({ db, actor }, { orderId }) => {
      const order = find(db.orders, orderId, "Pesanan");
      const payment = db.payments.find((entry) => entry.orderId === orderId);
      if (!payment || payment.method !== "transfer") throw new DomainError("Pesanan ini tidak memakai transfer manual.");
      markPaid(db, order, payment, actor, "Mutasi rekening dicek, transfer dikonfirmasi");
    },
  },
  "payment.simulate": {
    needs: ["payments", "manage"],
    handle: ({ db }, { orderId, outcome }) => {
      const order = find(db.orders, orderId, "Pesanan");
      const payment = db.payments.find((entry) => entry.orderId === orderId);
      if (!payment || payment.method !== "gateway" || payment.status !== "pending") throw new DomainError("Tidak ada pembayaran gateway yang menunggu pada pesanan ini.");
      if (outcome === "paid") markPaid(db, order, payment, SYSTEM, "Pembayaran terverifikasi (simulasi webhook)");
      if (outcome === "expired") {
        transition(db, order, "cancelled", SYSTEM, "Batas waktu bayar terlewati, stok dilepas");
        payment.status = "expired";
      }
      if (outcome === "mismatch") {
        payment.status = "exception";
        payment.issue = { kind: "mismatch", received: payment.amount - 10000, note: "Jumlah yang diterima kurang Rp10.000 dari total pesanan." };
        audit(db, SYSTEM, "Pembayaran", `${order.number}: jumlah tidak sesuai, perlu dicek`);
      }
    },
  },
  "payment.resolve": {
    needs: ["payments", "manage"],
    handle: ({ db, actor }, { paymentId, note }) => {
      const payment = find(db.payments, paymentId, "Pembayaran");
      const order = find(db.orders, payment.orderId, "Pesanan");
      if (payment.status !== "exception" || !payment.issue) throw new DomainError("Pembayaran ini sudah ditangani.");
      if (payment.issue.kind === "mismatch") {
        payment.status = "pending";
        markPaid(db, order, payment, actor, `Selisih pembayaran diterima. ${note}`);
      } else {
        payment.status = "refunded";
        order.history.push({ id: uid(db, "e"), at: isoNow(), actor, text: `Dana terlambat dicatat sudah dikembalikan. ${note}` });
        audit(db, actor, "Pembayaran", `${order.number}: dana terlambat dikembalikan`);
      }
      payment.issue = undefined;
    },
  },

  "product.save": {
    needs: ["products", "manage"],
    handle: ({ db, actor }, input) => {
      const skus = input.variants.map((variant) => variant.sku.toUpperCase());
      if (new Set(skus).size !== skus.length) throw new DomainError("Ada SKU yang sama di antara varian.");
      const taken = db.products.filter((product) => product.id !== input.id).flatMap((product) => product.variants).find((variant) => skus.includes(variant.sku));
      if (taken) throw new DomainError(`SKU ${taken.sku} sudah dipakai produk lain.`);
      const current = input.id ? find(db.products, input.id, "Produk") : undefined;
      const removed = current?.variants.find((variant) => variant.reserved > 0 && !input.variants.some((entry) => entry.id === variant.id));
      if (removed) throw new DomainError(`Varian ${variantLabel(removed)} masih ditahan pesanan, jadi belum bisa dihapus.`);
      const id = current?.id ?? uid(db, "prd");
      const variants = input.variants.map((variant, index): Variant => {
        const old = current?.variants.find((entry) => entry.id === variant.id);
        const variantId = old?.id ?? `${id}-${index}-${uid(db, "v")}`;
        if (!old && variant.onHand > 0) move(db, variantId, "in", variant.onHand, "Stok awal", actor);
        // Stok varian lama hanya berubah lewat halaman Stok agar selalu punya riwayat.
        return { ...variant, id: variantId, sku: variant.sku.toUpperCase(), onHand: old?.onHand ?? variant.onHand, reserved: old?.reserved ?? 0 };
      });
      const product = { id, name: input.name, category: input.category, kind: input.kind, description: input.description, photo: input.photo, promo: input.promo, status: current?.status ?? ("active" as const), variants };
      if (current) Object.assign(current, product);
      else db.products.unshift(product);
      audit(db, actor, "Produk", `${input.name} ${current ? "diubah" : "ditambahkan"}`);
      return { id };
    },
  },
  "product.status": {
    needs: ["products", "manage"],
    handle: ({ db, actor }, { id, status }) => {
      const product = find(db.products, id, "Produk");
      product.status = status;
      audit(db, actor, "Produk", `${product.name} ${status === "archived" ? "diarsipkan" : "diaktifkan kembali"}`);
    },
  },
  "product.import": {
    needs: ["products", "manage"],
    handle: ({ db, actor }, { rows }) => {
      let created = 0;
      let updated = 0;
      for (const row of rows) {
        const sku = row.sku.toUpperCase();
        const owner = db.products.find((product) => product.variants.some((variant) => variant.sku === sku));
        if (owner) {
          const variant = owner.variants.find((entry) => entry.sku === sku)!;
          variant.price = row.price;
          updated += 1;
          continue;
        }
        const id = uid(db, "v");
        const variant: Variant = { id, sku, color: row.color || "Standar", hex: "#9a9da3", size: row.size, price: row.price, onHand: row.stock, reserved: 0, safety: 0, min: 3 };
        if (row.stock) move(db, id, "in", row.stock, "Impor CSV", actor);
        const parent = db.products.find((product) => product.name.toLowerCase() === row.name.toLowerCase());
        if (parent) parent.variants.push(variant);
        else db.products.unshift({ id: uid(db, "prd"), name: row.name, category: row.category || "Lainnya", kind: "tunik", description: "", status: "active", variants: [variant] });
        created += 1;
      }
      audit(db, actor, "Produk", `Impor CSV: ${created} varian baru, ${updated} harga diperbarui`);
      return { created, updated };
    },
  },
  "stock.adjust": {
    needs: ["inventory", "manage"],
    handle: ({ db, actor }, { variantId, qty, reason }) => {
      const { variant, name } = findVariant(db, variantId);
      if (!qty) throw new DomainError("Jumlah perubahan tidak boleh nol.");
      if (variant.onHand + qty < variant.reserved) throw new DomainError(`Stok fisik tidak boleh di bawah ${variant.reserved} karena jumlah itu sedang ditahan pesanan.`);
      variant.onHand += qty;
      move(db, variantId, reason === "Penerimaan barang" ? "in" : "adjust", qty, reason, actor);
      audit(db, actor, "Stok", `${name}: ${qty > 0 ? "+" : ""}${qty} (${reason})`);
    },
  },
  "stock.limits": {
    needs: ["inventory", "manage"],
    handle: ({ db, actor }, { variantId, min, safety }) => {
      const { variant, name } = findVariant(db, variantId);
      Object.assign(variant, { min, safety });
      audit(db, actor, "Stok", `${name}: minimum ${min}, pengaman ${safety}`);
    },
  },
  "zone.save": {
    needs: ["shipping", "manage"],
    handle: ({ db, actor }, { id, price, eta }) => {
      const zone = find(db.zones, id, "Zona");
      Object.assign(zone, { price, eta });
      audit(db, actor, "Pengiriman", `Ongkir ${zone.name} menjadi ${rupiah(price)}`);
    },
  },

  "conversation.read": { needs: ["inbox", "manage"], handle: ({ db }, { id }) => void (find(db.conversations, id, "Percakapan").unread = 0) },
  "conversation.send": {
    needs: ["inbox", "manage"],
    handle: ({ db, actor }, { id, text }) => {
      const conversation = find(db.conversations, id, "Percakapan");
      assertCanWrite(conversation, actor);
      const fromSuggestion = conversation.suggestion;
      if (conversation.state === "ai" && !fromSuggestion) throw new DomainError("Ambil alih percakapan dulu sebelum membalas.");
      conversation.messages.push({ id: uid(db, "msg"), at: isoNow(), from: "staff", author: actor.name, text, tools: fromSuggestion?.tools });
      conversation.suggestion = undefined;
      conversation.unread = 0;
      if (conversation.state === "needs_human" || conversation.state === "closed") {
        conversation.state = "human";
        conversation.assignee = actor.name;
      }
    },
  },
  "conversation.dismissSuggestion": { needs: ["inbox", "manage"], handle: ({ db }, { id }) => void (find(db.conversations, id, "Percakapan").suggestion = undefined) },
  "conversation.takeOver": {
    needs: ["inbox", "manage"],
    handle: ({ db, actor }, { id }) => {
      const conversation = find(db.conversations, id, "Percakapan");
      if (conversation.state === "human" && conversation.assignee !== actor.name && !can(db.session.role, "approvals", "manage")) {
        throw new DomainError(`Percakapan ini sudah ditangani ${conversation.assignee}.`);
      }
      Object.assign(conversation, { state: "human", assignee: actor.name, suggestion: undefined, unread: 0 });
      conversation.messages.push({ id: uid(db, "msg"), at: isoNow(), from: "system", text: `${actor.name} mengambil alih. AI berhenti membalas.` });
      audit(db, actor, "Inbox", `Percakapan ${find(db.customers, conversation.customerId, "Pelanggan").name} diambil alih`);
    },
  },
  "conversation.release": {
    needs: ["inbox", "manage"],
    handle: ({ db, actor }, { id }) => {
      const conversation = find(db.conversations, id, "Percakapan");
      Object.assign(conversation, { state: "ai", assignee: undefined, handoffReason: undefined, misunderstood: 0 });
      conversation.messages.push({ id: uid(db, "msg"), at: isoNow(), from: "system", text: `${actor.name} mengembalikan percakapan ke AI.` });
    },
  },
  "conversation.simulate": {
    needs: ["inbox", "manage"],
    handle: ({ db }, { id, text }) => {
      const conversation = find(db.conversations, id, "Percakapan");
      const customer = find(db.customers, conversation.customerId, "Pelanggan");
      conversation.messages.push({ id: uid(db, "msg"), at: isoNow(), from: "customer", text });
      if (conversation.state === "closed") conversation.state = "ai";
      const agent = db.agents.find((entry) => entry.id === "sales")!;
      if (conversation.state !== "ai" || db.agentConfig.stopped || !agent.enabled) {
        conversation.unread += 1;
        return;
      }
      const reply = simulateReply({ text, conversation, customer, products: db.products, zones: db.zones, orders: db.orders, config: db.agentConfig });
      let outcome: "success" | "handoff" | "blocked" | "error" = reply.tools.some((tool) => !tool.ok) ? "blocked" : "success";
      let replyText = reply.text;
      const action = reply.action;
      try {
        if (action?.type === "draft") {
          const previous = db.orders.find((order) => order.id === conversation.orderId);
          if (previous?.status === "pending") transition(db, previous, "cancelled", AI, "Diganti draf baru");
          const order = createOrder(db, AI, { customerId: customer.id, channel: conversation.channel, items: [{ variantId: action.variantId, qty: action.qty }], city: action.city, address: customer.address, discount: 0, paymentMethod: "gateway" });
          conversation.orderId = order.id;
        }
        if (action?.type === "confirm") transition(db, find(db.orders, action.orderId, "Pesanan"), "awaiting_payment", { type: "customer", name: customer.name }, "Ringkasan pesanan disetujui, stok ditahan");
      } catch (error) {
        if (!(error instanceof DomainError)) throw error;
        outcome = "error";
        replyText = "Maaf, stoknya baru saja berubah. Saya cek ulang bersama tim, ya.";
        Object.assign(conversation, { state: "needs_human", handoffReason: error.message });
      }
      if (action?.type === "handoff") {
        outcome = "handoff";
        Object.assign(conversation, { state: "needs_human", handoffReason: action.reason });
        conversation.unread += 1;
      }
      conversation.misunderstood = action?.type === "misunderstood" ? conversation.misunderstood + 1 : 0;
      if (db.agentConfig.mode === "suggest" && conversation.state === "ai") {
        conversation.suggestion = { text: replyText, tools: reply.tools };
        conversation.unread += 1;
      } else {
        conversation.messages.push({ id: uid(db, "msg"), at: isoNow(), from: "ai", text: replyText, tools: reply.tools });
      }
      db.runs.unshift({
        id: uid(db, "r"), agentId: "sales", at: isoNow(), trigger: "Pesan pelanggan (simulasi)", outcome, conversationId: id, configVersion: db.agentConfig.version,
        summary: { success: db.agentConfig.mode === "suggest" ? "Saran disiapkan" : "Balasan terkirim", handoff: "Diserahkan ke petugas", blocked: "Tindakan ditolak, balasan tetap terkirim", error: "Stok berubah, diserahkan ke petugas" }[outcome],
        durationMs: reply.tools.reduce((sum, tool) => sum + tool.ms, 300), tokens: 0, steps: reply.tools,
      });
    },
  },

  "customer.save": {
    needs: ["customers", "manage"],
    handle: ({ db, actor }, input) => {
      if (db.customers.some((customer) => customer.phone === input.phone && customer.id !== input.id)) throw new DomainError("Nomor ini sudah terdaftar pada pelanggan lain.");
      if (input.id) {
        Object.assign(find(db.customers, input.id, "Pelanggan"), input);
        audit(db, actor, "Pelanggan", `Data ${input.name} diubah`);
        return { id: input.id };
      }
      const id = uid(db, "c");
      db.customers.unshift({ ...input, id, createdAt: isoNow(), notes: [] });
      audit(db, actor, "Pelanggan", `${input.name} ditambahkan`);
      return { id };
    },
  },
  "customer.note": {
    needs: ["customers", "manage"],
    handle: ({ db, actor }, { id, text }) => void find(db.customers, id, "Pelanggan").notes.unshift({ id: uid(db, "n"), at: isoNow(), by: actor.name, text }),
  },
  "customer.requestDelete": {
    needs: ["customers", "manage"],
    handle: ({ db, actor }, { id }) => {
      const customer = find(db.customers, id, "Pelanggan");
      if (db.approvals.some((entry) => entry.customerId === id && entry.kind === "delete_customer" && entry.status === "waiting")) throw new DomainError("Penghapusan sudah diajukan dan menunggu keputusan.");
      db.approvals.unshift({ id: uid(db, "ap"), kind: "delete_customer", title: `Hapus data pribadi ${customer.name}`, reason: "Nama, telepon, alamat, catatan, dan isi chat dihapus. Catatan transaksi tetap disimpan tanpa identitas.", customerId: id, requestedBy: actor, requestedAt: isoNow(), status: "waiting" });
      audit(db, actor, "Persetujuan", `Penghapusan data ${customer.name} diajukan`);
    },
  },

  "agent.toggle": {
    needs: ["agents", "manage"],
    handle: ({ db, actor }, { id, enabled }) => {
      const agent = find(db.agents, id, "Agent");
      if (agent.locked) throw new DomainError("Supervisor Agent tidak bisa dimatikan karena menjaga izin semua agent.");
      agent.enabled = enabled;
      audit(db, actor, "AI", `${agent.name} ${enabled ? "diaktifkan" : "dimatikan"}`);
    },
  },
  "agent.stop": {
    needs: ["agents", "manage"],
    handle: ({ db, actor }, { stopped }) => {
      db.agentConfig.stopped = stopped;
      audit(db, actor, "AI", stopped ? "Semua balasan AI dihentikan" : "Balasan AI dijalankan kembali");
    },
  },
  "agent.config": {
    needs: ["agents", "manage"],
    handle: ({ db, actor }, input) => {
      if (input.discountLimit < 0 || input.discountLimit > 30) throw new DomainError("Batas diskon harus antara 0 dan 30%.");
      db.agentConfig = { ...db.agentConfig, ...input, version: db.agentConfig.version + 1 };
      audit(db, actor, "AI", `Pengaturan AI disimpan sebagai versi ${db.agentConfig.version}`);
    },
  },
  "approval.decide": {
    needs: ["approvals", "manage"],
    handle: ({ db, actor }, { id, approve }) => {
      const approval = find(db.approvals, id, "Persetujuan");
      if (approval.status !== "waiting") throw new DomainError("Permintaan ini sudah diputuskan.");
      if (approval.requestedBy.name === actor.name) throw new DomainError("Anda tidak bisa memutuskan permintaan sendiri. Minta Pemilik atau Supervisor lain.");
      if (approve && approval.kind === "refund") {
        transition(db, find(db.orders, approval.orderId!, "Pesanan"), "refunded", actor, "Pengembalian dana disetujui");
      }
      if (approve && approval.kind === "delete_customer") {
        const customer = find(db.customers, approval.customerId!, "Pelanggan");
        Object.assign(customer, { name: "Pelanggan dihapus", phone: `terhapus-${customer.id}`, address: "-", consent: false, notes: [] });
        db.conversations = db.conversations.filter((conversation) => conversation.customerId !== customer.id);
        for (const order of db.orders.filter((entry) => entry.customerId === customer.id)) {
          order.address = "-";
          for (const event of order.history) if (event.actor.type === "customer") event.actor.name = "Pelanggan";
        }
        approval.title = "Hapus data pribadi pelanggan";
      }
      Object.assign(approval, { status: approve ? "approved" : "rejected", decidedBy: actor.name, decidedAt: isoNow() });
      audit(db, actor, "Persetujuan", `${approval.title}: ${approve ? "disetujui" : "ditolak"}`);
    },
  },

  "workflow.save": {
    needs: ["agents", "manage"],
    handle: ({ db, actor }, input) => {
      if (input.steps[0]?.type !== "trigger") throw new DomainError("Alur harus dimulai dengan satu pemicu.");
      if (!input.steps.some((step) => step.type === "action")) throw new DomainError("Tambahkan sedikitnya satu tindakan.");
      if (input.id) {
        Object.assign(find(db.workflows, input.id, "Alur"), input);
        audit(db, actor, "Alur", `${input.name} diubah`);
        return { id: input.id };
      }
      const id = uid(db, "w");
      db.workflows.push({ ...input, id, enabled: false, executions: [] });
      audit(db, actor, "Alur", `${input.name} dibuat`);
      return { id };
    },
  },
  "workflow.toggle": {
    needs: ["agents", "manage"],
    handle: ({ db, actor }, { id, enabled }) => {
      const workflow = find(db.workflows, id, "Alur");
      workflow.enabled = enabled;
      audit(db, actor, "Alur", `${workflow.name} ${enabled ? "diaktifkan" : "dimatikan"}`);
    },
  },
  "workflow.test": {
    needs: ["agents", "manage"],
    handle: ({ db }, { id }) => {
      const workflow = find(db.workflows, id, "Alur");
      const steps = workflow.steps.map((step) => ({ label: step.label, ok: true, note: { trigger: "Contoh kejadian dibuat", condition: "Terpenuhi pada data contoh", action: "Dilewati, tidak ada efek nyata" }[step.type] }));
      const detail = `${steps.length} langkah diperiksa tanpa mengubah data`;
      workflow.executions.unshift({ id: uid(db, "x"), at: isoNow(), test: true, status: "success", detail, steps });
      return { status: "success", detail };
    },
  },

  "member.invite": {
    needs: ["admin", "manage"],
    handle: ({ db, actor }, input) => {
      if (db.members.some((member) => member.email.toLowerCase() === input.email.toLowerCase())) throw new DomainError("Email ini sudah menjadi anggota tim.");
      db.members.push({ ...input, id: uid(db, "m"), status: "invited" });
      audit(db, actor, "Tim", `${input.name} diundang sebagai ${ROLE_LABEL[input.role]}`);
    },
  },
  "member.role": {
    needs: ["admin", "manage"],
    handle: ({ db, actor }, { id, role }) => {
      const member = find(db.members, id, "Anggota");
      if (member.role === "owner" && role !== "owner" && db.members.filter((entry) => entry.role === "owner").length === 1) throw new DomainError("Toko harus punya sedikitnya satu Pemilik.");
      member.role = role;
      audit(db, actor, "Tim", `${member.name} menjadi ${ROLE_LABEL[role]}`);
    },
  },
  "member.remove": {
    needs: ["admin", "manage"],
    handle: ({ db, actor }, { id }) => {
      const member = find(db.members, id, "Anggota");
      if (member.role === "owner") throw new DomainError("Pemilik tidak bisa dikeluarkan dari tim.");
      db.members = db.members.filter((entry) => entry.id !== id);
      audit(db, actor, "Tim", `${member.name} dikeluarkan dari tim`);
    },
  },

  "integration.save": {
    needs: ["admin", "manage"],
    handle: ({ db, actor }, { id, values }) => {
      const integration = find(db.integrations, id, "Integrasi");
      // Rahasia tidak pernah disimpan di browser; hanya empat karakter terakhir untuk pengenal.
      integration.saved = Object.fromEntries(integration.fields.map((field) => {
        const value = values[field.key] ?? "";
        return [field.key, field.secret ? `••••${value.slice(-4)}` : value];
      }));
      integration.status = "configured";
      integration.lastTest = undefined;
      audit(db, actor, "Integrasi", `Kredensial ${integration.name} diisi (mode demo)`);
    },
  },
  "integration.test": {
    needs: ["admin", "manage"],
    handle: ({ db }, { id }) => {
      const integration = find(db.integrations, id, "Integrasi");
      const result = { ok: true, text: "Adapter mock merespons. Koneksi ke layanan asli belum diuji karena backend belum tersedia." };
      integration.lastTest = { at: isoNow(), ...result };
      return result;
    },
  },
  "integration.disconnect": {
    needs: ["admin", "manage"],
    handle: ({ db, actor }, { id }) => {
      const integration = find(db.integrations, id, "Integrasi");
      Object.assign(integration, { status: "mock", saved: {}, lastTest: undefined });
      audit(db, actor, "Integrasi", `Kredensial ${integration.name} dihapus`);
    },
  },

  "settings.save": {
    needs: ["admin", "manage"],
    handle: ({ db, actor }, input) => {
      Object.assign(db.settings, input);
      if (input.accountName) db.members.find((member) => member.role === "owner")!.name = input.accountName;
      audit(db, actor, "Pengaturan", "Pengaturan toko diperbarui");
    },
  },
  "plan.change": {
    needs: ["admin", "manage"],
    handle: ({ db, actor }, { id }) => {
      db.plan.id = id;
      audit(db, actor, "Langganan", `Paket diganti ke ${id}`);
    },
  },
};

export function execute<K extends CommandName>(db: Db, name: K, input: Commands[K][0]): CommandResult<K> {
  const { role } = db.session;
  const definition = definitions[name] as Definition<K>;
  if (definition.needs && !can(role, ...definition.needs)) {
    throw new DomainError(`Peran ${ROLE_LABEL[role]} tidak punya akses untuk mengubah ${AREA_LABEL[definition.needs[0]].toLowerCase()}.`);
  }
  const member = db.members.find((entry) => entry.role === role);
  const actor: Actor = { type: "staff", name: member?.name ?? ROLE_LABEL[role] };
  return definition.handle({ db, actor, role }, input);
}
