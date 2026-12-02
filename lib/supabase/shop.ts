import "server-only";
import { getAccountAccess } from "./access";
import { createClient } from "./server";
import { shopDetailsSchema } from "../validation";
import { normalizePakistanPhone } from "../phone";
import type { ShopDetails } from "../types";

async function ownerContext() {
  const access = await getAccountAccess();
  if (!access || access.role !== "owner") throw new Error("Access denied");
  return { shopId: access.shopId, client: await createClient() };
}

export async function loadShopDetails(): Promise<ShopDetails> {
  const { shopId, client } = await ownerContext();
  const { data, error } = await client.from("shops").select("name,business_phone").eq("id", shopId).maybeSingle();
  if (error || !data) throw new Error("Unable to load shop details");
  return { name: data.name, phone: data.business_phone };
}

export async function saveShopDetails(input: unknown): Promise<void> {
  const { shopId, client } = await ownerContext();
  const value = await shopDetailsSchema.validate(input, { strict: true, abortEarly: false });
  const phone = normalizePakistanPhone(value.phone);
  if (!phone) throw new Error("Invalid Pakistani phone number");
  const { data, error } = await client.from("shops")
    .update({ name: value.name.trim(), business_phone: phone })
    .eq("id", shopId).eq("is_active", true)
    .select("id").maybeSingle();
  if (error || !data) throw new Error("Unable to save shop details");
}
