import type { CommerceGateway } from "./contracts";
import { DemoGateway } from "./demo/demo-gateway";

export const demoGateway = new DemoGateway();

/** Ganti dengan HttpGateway saat backend Phase 6 tersedia. */
export const gateway: CommerceGateway = demoGateway;

export { DomainError } from "./contracts";
export type * from "./contracts";
