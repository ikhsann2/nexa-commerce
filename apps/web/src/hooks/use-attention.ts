"use client";

import { useMemo } from "react";
import { buildAttention, type AttentionItem } from "@/domain/attention";
import { useResource } from "./use-data";

export function useAttention(): AttentionItem[] | undefined {
  const session = useResource("session").data;
  const conversations = useResource("conversations").data;
  const customers = useResource("customers").data;
  const approvals = useResource("approvals").data;
  const payments = useResource("payments").data;
  const orders = useResource("orders").data;
  const products = useResource("products").data;
  return useMemo(() => {
    if (!session || !conversations || !customers || !approvals || !payments || !orders || !products) return undefined;
    return buildAttention({ conversations, customers, approvals, payments, orders, products }, session.role);
  }, [session, conversations, customers, approvals, payments, orders, products]);
}
