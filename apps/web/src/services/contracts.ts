import type {
  Agent, AgentConfig, AgentId, AgentRun, Approval, AuditLog, Channel, Conversation, Customer, Integration, Member,
  Order, OrderStatus, Payment, PaymentMethod, PlanId, Product, Role, Session, Settings, ShippingZone, StockMovement,
  ToolPermission, Workflow, WorkflowStep,
} from "@/domain/types";

/** Data yang dapat dibaca UI. Adapter HTTP nantinya memetakan setiap kunci ke satu endpoint GET. */
export interface Resources {
  session: Session;
  settings: Settings;
  plan: { id: PlanId; renewsAt: string; usage: { conversations: number; members: number; products: number } };
  products: Product[];
  movements: StockMovement[];
  orders: Order[];
  payments: Payment[];
  customers: Customer[];
  conversations: Conversation[];
  zones: ShippingZone[];
  agents: Agent[];
  agentConfig: AgentConfig;
  runs: AgentRun[];
  approvals: Approval[];
  workflows: Workflow[];
  members: Member[];
  integrations: Integration[];
  audit: AuditLog[];
}

export type ResourceKey = keyof Resources;

export interface VariantInput {
  id?: string;
  sku: string;
  color: string;
  hex: string;
  size: string;
  price: number;
  onHand: number;
  safety: number;
  min: number;
}

export interface ProductInput {
  id?: string;
  name: string;
  category: string;
  kind: Product["kind"];
  description: string;
  photo?: string;
  promo?: Product["promo"];
  variants: VariantInput[];
}

export interface ImportRow {
  name: string;
  category: string;
  sku: string;
  color: string;
  size: string;
  price: number;
  stock: number;
}

export interface OrderInput {
  customerId: string;
  channel: Channel;
  items: { variantId: string; qty: number }[];
  city: string;
  address: string;
  discount: number;
  paymentMethod: PaymentMethod;
  conversationId?: string;
}

type Ok = void;

/** Perubahan data: [masukan, hasil]. Setiap perintah kelak menjadi satu endpoint POST. */
export interface Commands {
  "session.signIn": [{ role?: Role; storeName?: string; accountName?: string; accountEmail?: string }, Ok];
  "session.signOut": [Record<string, never>, Ok];
  "session.role": [{ role: Role }, Ok];

  "order.create": [OrderInput, { id: string; number: string }];
  "order.transition": [{ id: string; to: OrderStatus }, Ok];
  "order.ship": [{ id: string; courier: string; tracking: string }, Ok];
  "refund.request": [{ orderId: string; reason: string }, Ok];

  "payment.confirmTransfer": [{ orderId: string }, Ok];
  "payment.simulate": [{ orderId: string; outcome: "paid" | "expired" | "mismatch" }, Ok];
  "payment.resolve": [{ paymentId: string; note: string }, Ok];

  "product.save": [ProductInput, { id: string }];
  "product.status": [{ id: string; status: Product["status"] }, Ok];
  "product.import": [{ rows: ImportRow[] }, { created: number; updated: number }];
  "stock.adjust": [{ variantId: string; qty: number; reason: string }, Ok];
  "stock.limits": [{ variantId: string; min: number; safety: number }, Ok];
  "zone.save": [{ id: string; price: number; eta: string }, Ok];

  "conversation.read": [{ id: string }, Ok];
  "conversation.send": [{ id: string; text: string }, Ok];
  "conversation.dismissSuggestion": [{ id: string }, Ok];
  "conversation.takeOver": [{ id: string }, Ok];
  "conversation.release": [{ id: string }, Ok];
  "conversation.simulate": [{ id: string; text: string }, Ok];

  "customer.save": [{ id?: string; name: string; phone: string; city: string; address: string; consent: boolean }, { id: string }];
  "customer.note": [{ id: string; text: string }, Ok];
  "customer.requestDelete": [{ id: string }, Ok];

  "agent.toggle": [{ id: AgentId; enabled: boolean }, Ok];
  "agent.stop": [{ stopped: boolean }, Ok];
  "agent.config": [{ mode: AgentConfig["mode"]; tone: AgentConfig["tone"]; discountLimit: number; tools: Record<string, ToolPermission> }, Ok];
  "approval.decide": [{ id: string; approve: boolean }, Ok];

  "workflow.save": [{ id?: string; name: string; description: string; steps: WorkflowStep[] }, { id: string }];
  "workflow.toggle": [{ id: string; enabled: boolean }, Ok];
  "workflow.test": [{ id: string }, { status: "success" | "stopped" | "failed"; detail: string }];

  "member.invite": [{ name: string; email: string; role: Role }, Ok];
  "member.role": [{ id: string; role: Role }, Ok];
  "member.remove": [{ id: string }, Ok];

  "integration.save": [{ id: string; values: Record<string, string> }, Ok];
  "integration.test": [{ id: string }, { ok: boolean; text: string }];
  "integration.disconnect": [{ id: string }, Ok];

  "settings.save": [Partial<Settings>, Ok];
  "plan.change": [{ id: PlanId }, Ok];
}

export type CommandName = keyof Commands;
export type CommandInput<K extends CommandName> = Commands[K][0];
export type CommandResult<K extends CommandName> = Commands[K][1];

/** Kesalahan yang pesannya aman dan berguna untuk ditampilkan ke pengguna. */
export class DomainError extends Error {
  override name = "DomainError";
}

/**
 * Satu-satunya pintu UI menuju data. Saat backend siap, tulis HttpGateway dengan antarmuka ini
 * lalu ganti di services/index.ts. Tidak ada komponen yang perlu berubah.
 */
export interface CommerceGateway {
  readonly mode: "demo" | "live";
  read<K extends ResourceKey>(key: K): Promise<Resources[K]>;
  run<K extends CommandName>(name: K, input: CommandInput<K>): Promise<CommandResult<K>>;
}
