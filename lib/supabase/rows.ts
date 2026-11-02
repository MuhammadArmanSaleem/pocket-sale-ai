import type { TicketStatus } from "../types";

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
