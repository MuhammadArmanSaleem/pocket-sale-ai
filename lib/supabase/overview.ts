import "server-only";
import { LOW_STOCK_THRESHOLD } from "../constants";
import type {
  AdminOverview,
  AdminShopSummary,
  AdminTicketSummary,
  ConversationActivityPoint,
  ConversationSummary,
  OwnerOverview,
  OwnerProductSummary,
} from "../types";
import { getAccountAccess } from "./access";
import { ownerDisplayName } from "./admin-directory";
import {
  conversationSelectColumns,
  parseConversation,
  parseConversationActivity,
} from "./conversations";
import { asRow, isTicketStatus, readBoolean, readList, readNumber, readText } from "./rows";
import { createClient } from "./server";

function readCount(value: number | null | undefined): number {
  return typeof value === "number" ? value : 0;
}

function parseOwnerProduct(value: unknown): OwnerProductSummary | null {
  const source = asRow(value);
  const id = readText(source, "id");
  const name = readText(source, "name");
  const visible = readBoolean(source, "is_visible");
  if (!id || !name || visible === null) return null;
  const variants = readList(source, "product_variants");
  const stocks = variants
    .map((variant) => readNumber(asRow(variant), "stock_quantity"))
    .filter((stock): stock is number => stock !== null);
  return {
    id,
    name,
    category: readText(source, "category") ?? "",
    visible,
    updatedAt: readText(source, "updated_at") ?? "",
    variantCount: stocks.length,
    lowStockCount: stocks.filter((stock) => stock <= LOW_STOCK_THRESHOLD).length,
  };
}

function parseAdminShop(value: unknown): AdminShopSummary | null {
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
  };
}

function parseAdminTicket(value: unknown): AdminTicketSummary | null {
  const source = asRow(value);
  const id = readText(source, "id");
  const subject = readText(source, "subject");
  const status = readText(source, "status");
  const shopId = readText(source, "shop_id");
  if (!id || !subject || !shopId || !isTicketStatus(status)) return null;
  return {
    id,
    subject,
    status,
    shopId,
    shopName: "",
    createdAt: readText(source, "created_at") ?? "",
  };
}

// Reads only through the caller's session. RLS narrows every query to the
// owner's shop or the admin directory, never the service role.
export async function getOwnerOverview(): Promise<OwnerOverview> {
  const access = await getAccountAccess();
  if (!access || access.role !== "owner") throw new Error("Access denied");
  const shopId = access.shopId;
  const client = await createClient();
  const [productRows, visibleRows, variantRows, lowStockRows, openRows, waitingRows, recent, conversationRows, openConversationRows, recentConversations, activityRows] = await Promise.all([
    client.from("products").select("id", { count: "exact", head: true }).eq("shop_id", shopId),
    client.from("products").select("id", { count: "exact", head: true }).eq("shop_id", shopId).eq("is_visible", true),
    client.from("product_variants").select("id", { count: "exact", head: true }).eq("shop_id", shopId),
    client.from("product_variants").select("id", { count: "exact", head: true }).eq("shop_id", shopId).lte("stock_quantity", LOW_STOCK_THRESHOLD),
    client.from("support_tickets").select("id", { count: "exact", head: true }).eq("shop_id", shopId).eq("status", "open"),
    client.from("support_tickets").select("id", { count: "exact", head: true }).eq("shop_id", shopId).eq("status", "waiting"),
    client.from("products").select("id,name,category,is_visible,updated_at,product_variants(stock_quantity)").eq("shop_id", shopId).order("created_at", { ascending: false }).limit(5),
    client.from("conversations").select("id", { count: "exact", head: true }).eq("shop_id", shopId),
    client.from("conversations").select("id", { count: "exact", head: true }).eq("shop_id", shopId).eq("status", "open"),
    client.from("conversations").select(conversationSelectColumns).eq("shop_id", shopId).order("last_message_at", { ascending: false }).limit(5),
    client.rpc("owner_conversation_activity", { target_shop: shopId }),
  ]);
  if (productRows.error || visibleRows.error || variantRows.error || lowStockRows.error || openRows.error || waitingRows.error || recent.error || conversationRows.error || openConversationRows.error || recentConversations.error || activityRows.error) {
    throw new Error("Unable to load the dashboard");
  }
  const totalProducts = readCount(productRows.count);
  const visibleProducts = readCount(visibleRows.count);
  return {
    products: { total: totalProducts, visible: visibleProducts, hidden: totalProducts - visibleProducts },
    variants: { total: readCount(variantRows.count), lowStock: readCount(lowStockRows.count) },
    support: { open: readCount(openRows.count), waiting: readCount(waitingRows.count) },
    conversations: {
      total: readCount(conversationRows.count),
      open: readCount(openConversationRows.count),
      activity: Array.isArray(activityRows.data)
        ? (activityRows.data as unknown[])
          .map(parseConversationActivity)
          .filter((point): point is ConversationActivityPoint => point !== null)
        : [],
      recent: Array.isArray(recentConversations.data)
        ? (recentConversations.data as unknown[])
          .map(parseConversation)
          .filter((conversation): conversation is ConversationSummary => conversation !== null)
        : [],
    },
    lowStockLimit: LOW_STOCK_THRESHOLD,
    recentProducts: Array.isArray(recent.data)
      ? recent.data.map(parseOwnerProduct).filter((product): product is OwnerProductSummary => product !== null)
      : [],
  };
}

export async function getAdminOverview(): Promise<AdminOverview> {
  const access = await getAccountAccess();
  if (!access || access.role !== "admin") throw new Error("Access denied");
  const client = await createClient();
  const [shopRows, activeRows, suspendedRows, openRows, waitingRows, resolvedRows, recent, ticketRows] = await Promise.all([
    client.from("shops").select("id", { count: "exact", head: true }),
    client.from("shops").select("id", { count: "exact", head: true }).eq("is_active", true),
    client.from("shops").select("id", { count: "exact", head: true }).eq("is_active", false),
    client.from("support_tickets").select("id", { count: "exact", head: true }).eq("status", "open"),
    client.from("support_tickets").select("id", { count: "exact", head: true }).eq("status", "waiting"),
    client.from("support_tickets").select("id", { count: "exact", head: true }).eq("status", "resolved"),
    client.from("shops").select("id,name,business_phone,is_active,profiles(display_name)").order("created_at", { ascending: false }).limit(5),
    client.from("support_tickets").select("id,subject,status,shop_id,created_at").eq("status", "open").order("created_at", { ascending: false }).limit(5),
  ]);
  if (shopRows.error || activeRows.error || suspendedRows.error || openRows.error || waitingRows.error || resolvedRows.error || recent.error || ticketRows.error) {
    throw new Error("Unable to load the dashboard");
  }
  const openTickets = Array.isArray(ticketRows.data)
    ? ticketRows.data.map(parseAdminTicket).filter((ticket): ticket is AdminTicketSummary => ticket !== null)
    : [];
  const shopNames = new Map<string, string>();
  for (const shop of Array.isArray(recent.data) ? recent.data : []) {
    const source = asRow(shop);
    const id = readText(source, "id");
    const name = readText(source, "name");
    if (id && name) shopNames.set(id, name);
  }
  const missingShopIds = [...new Set(openTickets.map((ticket) => ticket.shopId))].filter((id) => !shopNames.has(id));
  if (missingShopIds.length > 0) {
    const { data, error } = await client.from("shops").select("id,name").in("id", missingShopIds);
    if (error) throw new Error("Unable to load the dashboard");
    for (const shop of Array.isArray(data) ? data : []) {
      const source = asRow(shop);
      const id = readText(source, "id");
      const name = readText(source, "name");
      if (id && name) shopNames.set(id, name);
    }
  }
  return {
    shops: { total: readCount(shopRows.count), active: readCount(activeRows.count), suspended: readCount(suspendedRows.count) },
    tickets: { open: readCount(openRows.count), waiting: readCount(waitingRows.count), resolved: readCount(resolvedRows.count) },
    recentShops: Array.isArray(recent.data)
      ? recent.data.map(parseAdminShop).filter((shop): shop is AdminShopSummary => shop !== null)
      : [],
    openTickets: openTickets.map((ticket) => ({ ...ticket, shopName: shopNames.get(ticket.shopId) ?? "" })),
  };
}
