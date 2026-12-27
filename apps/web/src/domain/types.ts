/** Tipe inti NEXA. Uang selalu bilangan bulat rupiah, waktu selalu ISO 8601. */

export type Role = "owner" | "supervisor" | "sales" | "cs" | "warehouse";
export type Channel = "whatsapp" | "instagram" | "website";
export type ActorType = "ai" | "staff" | "system" | "customer";

export interface Actor {
  type: ActorType;
  name: string;
}

export type OrderStatus =
  | "pending"
  | "awaiting_payment"
  | "paid"
  | "processing"
  | "shipped"
  | "completed"
  | "cancelled"
  | "refunded";

export interface OrderItem {
  variantId: string;
  productName: string;
  variantLabel: string;
  sku: string;
  qty: number;
  price: number;
}

export interface OrderEvent {
  id: string;
  at: string;
  actor: Actor;
  text: string;
  from?: OrderStatus;
  to?: OrderStatus;
}

export type PaymentMethod = "gateway" | "transfer";

export interface Order {
  id: string;
  number: string;
  customerId: string;
  channel: Channel;
  status: OrderStatus;
  items: OrderItem[];
  discount: number;
  shippingCost: number;
  zoneId: string;
  address: string;
  city: string;
  courier?: string;
  tracking?: string;
  paymentMethod: PaymentMethod;
  proofAttached?: boolean;
  createdBy: Actor;
  createdAt: string;
  paidAt?: string;
  expiresAt?: string;
  history: OrderEvent[];
}

export type PaymentStatus = "pending" | "paid" | "expired" | "exception" | "refunded" | "cancelled";

export interface Payment {
  id: string;
  orderId: string;
  method: PaymentMethod;
  amount: number;
  status: PaymentStatus;
  reference: string;
  createdAt: string;
  paidAt?: string;
  confirmedBy?: Actor;
  issue?: { kind: "late" | "mismatch"; received: number; note: string };
}

export type ProductKind = "gamis" | "tunik" | "hijab" | "mukena" | "celana" | "outer" | "koko" | "ciput";

export interface Variant {
  id: string;
  sku: string;
  color: string;
  hex: string;
  size: string;
  price: number;
  onHand: number;
  reserved: number;
  safety: number;
  min: number;
}

export interface Product {
  id: string;
  name: string;
  category: string;
  kind: ProductKind;
  description: string;
  status: "active" | "archived";
  promo?: { percent: number; until: string };
  photo?: string;
  variants: Variant[];
}

export type MovementKind = "in" | "out" | "reserve" | "release" | "adjust";

export interface StockMovement {
  id: string;
  variantId: string;
  at: string;
  kind: MovementKind;
  qty: number;
  source: string;
  actor: Actor;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  city: string;
  address: string;
  consent: boolean;
  createdAt: string;
  notes: { id: string; at: string; by: string; text: string }[];
}

export interface ToolCall {
  tool: string;
  input: string;
  output: string;
  ok: boolean;
  ms: number;
}

export interface Message {
  id: string;
  at: string;
  from: ActorType;
  author?: string;
  text: string;
  image?: "proof";
  tools?: ToolCall[];
}

export type ConversationState = "ai" | "needs_human" | "human" | "closed";

export interface Conversation {
  id: string;
  customerId: string;
  channel: Channel;
  state: ConversationState;
  assignee?: string;
  handoffReason?: string;
  unread: number;
  misunderstood: number;
  suggestion?: { text: string; tools: ToolCall[] };
  orderId?: string;
  messages: Message[];
}

export type AgentId =
  | "sales"
  | "product"
  | "memory"
  | "order"
  | "payment"
  | "shipping"
  | "retention"
  | "analytics"
  | "supervisor";

export interface Agent {
  id: AgentId;
  name: string;
  enabled: boolean;
  locked?: boolean;
  engine: "LLM" | "Aturan pasti" | "Aturan + LLM";
  goal: string;
  trigger: string;
  input: string;
  output: string;
  tools: string[];
  access: string;
  onError: string;
}

export type ToolPermission = "allow" | "approval" | "deny";

export interface AgentConfig {
  version: number;
  mode: "suggest" | "auto";
  stopped: boolean;
  tone: "ramah" | "singkat" | "formal";
  discountLimit: number;
  tools: Record<string, ToolPermission>;
}

export interface AgentRun {
  id: string;
  agentId: AgentId;
  at: string;
  trigger: string;
  outcome: "success" | "handoff" | "blocked" | "error";
  summary: string;
  durationMs: number;
  tokens: number;
  configVersion: number;
  conversationId?: string;
  steps: ToolCall[];
}

export interface Approval {
  id: string;
  kind: "refund" | "discount" | "broadcast" | "delete_customer";
  title: string;
  reason: string;
  amount?: number;
  orderId?: string;
  customerId?: string;
  requestedBy: Actor;
  requestedAt: string;
  status: "waiting" | "approved" | "rejected";
  decidedBy?: string;
  decidedAt?: string;
}

export interface WorkflowStep {
  id: string;
  type: "trigger" | "condition" | "action";
  label: string;
}

export interface WorkflowExecution {
  id: string;
  at: string;
  test: boolean;
  status: "success" | "stopped" | "failed";
  detail: string;
  steps: { label: string; ok: boolean; note: string }[];
}

export interface Workflow {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
  steps: WorkflowStep[];
  executions: WorkflowExecution[];
}

export interface Member {
  id: string;
  name: string;
  email: string;
  role: Role;
  status: "active" | "invited";
  lastSeen?: string;
}

export interface Integration {
  id: string;
  name: string;
  group: "Kanal" | "Pembayaran" | "Pengiriman" | "Lainnya";
  description: string;
  stage: "MVP" | "Versi 1.0" | "Versi 2.0";
  status: "mock" | "configured" | "planned";
  fields: { key: string; label: string; secret: boolean }[];
  saved: Record<string, string>;
  lastTest?: { at: string; ok: boolean; text: string };
}

export interface ShippingZone {
  id: string;
  name: string;
  cities: string[];
  price: number;
  eta: string;
}

export interface AuditLog {
  id: string;
  at: string;
  actor: Actor;
  area: string;
  text: string;
}

export type PlanId = "rintis" | "tumbuh" | "skala";

export interface Settings {
  storeName: string;
  category: string;
  city: string;
  address: string;
  openFrom: string;
  openTo: string;
  accountName: string;
  accountEmail: string;
  notify: { handoff: boolean; approval: boolean; payment: boolean; stock: boolean; daily: boolean };
}

export interface Session {
  signedIn: boolean;
  role: Role;
}
