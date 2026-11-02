import "server-only";
import { getAccountAccess } from "./access";
import { createClient } from "./server";
import { asRow, readBoolean, readText } from "./rows";
import { adminShopStatusSchema } from "../validation";
import type { AdminShopDirectoryEntry } from "../types";

function parseShop(value: unknown, queryCounts: ReadonlyMap<string, number>): AdminShopDirectoryEntry | null {
  const source = asRow(value);
  const id = readText(source, "id");
  const name = readText(source, "name");
  const active = readBoolean(source, "is_active");
  if (!id || !name || active === null) return null;
  return {
    id,
    name,
    ownerName: ownerDisplayName(source?.profiles),
    phone: readText(source, "business_phone") ?? "",
    active,
    queryCount: queryCounts.get(id) ?? 0,
  };
}

export async function listAdminShops(): Promise<AdminShopDirectoryEntry[]> {
  const access = await getAccountAccess();
  if (!access || access.role !== "admin") throw new Error("Access denied");
  const client = await createClient();
  const [shopResult, queryResult] = await Promise.all([
    client.from("shops").select("id,name,business_phone,is_active,profiles(display_name)").order("created_at", { ascending: false }).limit(50),
    client.from("support_tickets").select("shop_id"),
  ]);
  if (shopResult.error || !shopResult.data || queryResult.error) throw new Error("Unable to load shops");
  const queryCounts = new Map<string, number>();
  for (const row of Array.isArray(queryResult.data) ? queryResult.data : []) {
    const shopId = readText(asRow(row), "shop_id");
    if (shopId) queryCounts.set(shopId, (queryCounts.get(shopId) ?? 0) + 1);
  }
  return (Array.isArray(shopResult.data) ? shopResult.data : [])
    .map((value) => parseShop(value, queryCounts))
    .filter((shop): shop is AdminShopDirectoryEntry => shop !== null);
}

export async function setShopActive(input: unknown): Promise<void> {
  const access = await getAccountAccess();
  if (!access || access.role !== "admin") throw new Error("Access denied");
  const value = await adminShopStatusSchema.validate(input, { strict: true, abortEarly: false });
  const client = await createClient();
  const { error } = await client.rpc("set_shop_active", { target_shop: value.shopId, active: value.active });
  if (error) throw new Error("Unable to update shop status");
}

export function ownerDisplayName(value: unknown): string {
  if (Array.isArray(value)) return ownerDisplayName(value[0]);
  if (typeof value === "object" && value !== null && "display_name" in value && typeof value.display_name === "string") return value.display_name;
  return "—";
}
