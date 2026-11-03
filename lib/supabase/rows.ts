import type {
  ConversationHandling,
  ConversationIntent,
  ConversationSender,
  ConversationStatus,
  OrderStatus,
  TicketStatus,
} from "../types";

// Supabase responses arrive untyped here; every field is narrowed before use.
export type Row = Record<string, unknown>;

export function asRow(value: unknown): Row | null {
  return typeof value === "object" && value !== null ? (value as Row) : null;
}

export function readText(source: Row | null, key: string): string | null {
  const value = source?.[key];
  return typeof value === "string" ? value : null;
}

export function readNumber(source: Row | null, key: string): number | null {
  const value = source?.[key];
  return typeof value === "number" ? value : null;
}

export function readBoolean(source: Row | null, key: string): boolean | null {
  const value = source?.[key];
  return typeof value === "boolean" ? value : null;
}

export function readList(source: Row | null, key: string): unknown[] {
  const value = source?.[key];
  return Array.isArray(value) ? value : [];
}

export function isTicketStatus(value: string | null): value is TicketStatus {
  return value === "open" || value === "waiting" || value === "resolved";
}

export function isRole(value: string | null): value is "owner" | "admin" {
  return value === "owner" || value === "admin";
}

export function isConversationStatus(value: string | null): value is ConversationStatus {
  return value === "open" || value === "closed";
}

export function isConversationHandling(value: string | null): value is ConversationHandling {
  return value === "ai" || value === "seller";
}

export function isConversationIntent(value: string | null): value is ConversationIntent {
  return value === "product" || value === "delivery" || value === "order" || value === "other";
}

export function isConversationSender(value: string | null): value is ConversationSender {
  return value === "customer" || value === "ai" || value === "seller" || value === "system";
}

export function readDecimal(source: Row | null, key: string): number | null {
  const value = source?.[key];
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

export function isOrderStatus(value: string | null): value is OrderStatus {
  return value === "draft" || value === "confirmed" || value === "cancelled";
}
