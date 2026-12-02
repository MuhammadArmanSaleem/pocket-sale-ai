import "server-only";
import { ORDER_PAGE_SIZE } from "../constants";
import type {
  OrderCreateInput,
  OrderItemSummary,
  OrderStockVariant,
  OrderSummary,
} from "../types";
import { orderCreateSchema, orderIdSchema } from "../validation";
import { normalizePakistanPhone } from "../phone";
import { getAccountAccess } from "./access";
import {
  asRow,
  isOrderStatus,
  readDecimal,
  readList,
  readText,
} from "./rows";
import { createClient } from "./server";

// Order writes go through security-definer functions; the client never sends
// prices, totals or order numbers. Reads stay owner-scoped through RLS.
const orderSelectColumns =
  "id,order_number,customer_name,customer_phone,status,subtotal,delivery_charge,total,conversation_id,created_at,confirmed_at,cancelled_at,order_draft_items(id,variant_id,quantity,product_name_snapshot,size_snapshot,colour_snapshot,unit_price_snapshot)";

export class InsufficientStockError extends Error {
  constructor() {
    super("insufficient_stock");
    this.name = "InsufficientStockError";
  }
}

async function ownerContext() {
  const access = await getAccountAccess();
  if (!access || access.role !== "owner") throw new Error("Access denied");
  return { shopId: access.shopId, client: await createClient() };
}

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

function parseOrderItem(value: unknown): OrderItemSummary | null {
  const source = asRow(value);
  const id = readText(source, "id");
  const variantId = readText(source, "variant_id");
  const name = readText(source, "product_name_snapshot");
  const size = readText(source, "size_snapshot");
  const colour = readText(source, "colour_snapshot");
  const quantity = readDecimal(source, "quantity");
  const unitPrice = readDecimal(source, "unit_price_snapshot");
  if (!id || !variantId || !name || !size || !colour) return null;
  if (quantity === null || unitPrice === null) return null;
  return {
    id,
    variantId,
    name,
    size,
    colour,
    quantity,
    unitPrice,
    lineTotal: roundMoney(quantity * unitPrice),
  };
}

export function parseOrder(value: unknown): OrderSummary | null {
  const source = asRow(value);
  const id = readText(source, "id");
  const orderNumber = readDecimal(source, "order_number");
  const customerName = readText(source, "customer_name");
  const customerPhone = readText(source, "customer_phone");
  const status = readText(source, "status");
  const subtotal = readDecimal(source, "subtotal");
  const deliveryCharge = readDecimal(source, "delivery_charge");
  const total = readDecimal(source, "total");
  if (!id || orderNumber === null || !customerName || !customerPhone) return null;
  if (!isOrderStatus(status) || subtotal === null || deliveryCharge === null || total === null) {
    return null;
  }
  return {
    id,
    orderNumber,
    customerName,
    customerPhone,
    status,
    subtotal,
    deliveryCharge,
    total,
    conversationId: readText(source, "conversation_id"),
    createdAt: readText(source, "created_at") ?? "",
    confirmedAt: readText(source, "confirmed_at"),
    cancelledAt: readText(source, "cancelled_at"),
    items: readList(source, "order_draft_items")
      .map(parseOrderItem)
      .filter((item): item is OrderItemSummary => item !== null),
  };
}

export async function listOrders(): Promise<OrderSummary[]> {
  const { shopId, client } = await ownerContext();
  const { data, error } = await client
    .from("order_drafts")
    .select(orderSelectColumns)
    .eq("shop_id", shopId)
    .order("created_at", { ascending: false })
    .limit(ORDER_PAGE_SIZE);
  if (error || !data) throw new Error("Unable to load orders");
  return (data as unknown[])
    .map(parseOrder)
    .filter((order): order is OrderSummary => order !== null);
}

export async function listOrderVariants(): Promise<OrderStockVariant[]> {
  const { shopId, client } = await ownerContext();
  const { data, error } = await client
    .from("products")
    .select("id,name,product_variants(id,size,colour,unit_price,stock_quantity)")
    .eq("shop_id", shopId)
    .order("name", { ascending: true });
  if (error || !data) throw new Error("Unable to load catalogue");
  return (data as unknown[]).flatMap((value) => {
    const product = asRow(value);
    const productId = readText(product, "id");
    const productName = readText(product, "name");
    if (!productId || !productName) return [];
    return readList(product, "product_variants").flatMap((variantValue) => {
      const variant = asRow(variantValue);
      const variantId = readText(variant, "id");
      const size = readText(variant, "size");
      const colour = readText(variant, "colour");
      const price = readDecimal(variant, "unit_price");
      const stock = readDecimal(variant, "stock_quantity");
      if (!variantId || !size || !colour || price === null || stock === null) return [];
      return [{ variantId, productId, productName, size, colour, price, stock }];
    });
  });
}

export async function createOrder(
  input: unknown,
): Promise<{ orderId: string; orderNumber: number }> {
  const { shopId, client } = await ownerContext();
  const value = await orderCreateSchema.validate(input, { strict: true, abortEarly: false });
  const phone = normalizePakistanPhone(value.customerPhone);
  if (!phone) throw new Error("Invalid customer phone");
  const { data, error } = await client.rpc("create_order_draft", {
    target_shop: shopId,
    buyer_name: value.customerName.trim(),
    buyer_phone: phone,
    delivery_fee: value.deliveryCharge,
    conversation: value.conversationId,
    items: value.items.map((item: OrderCreateInput["items"][number]) => ({
      variantId: item.variantId,
      quantity: item.quantity,
    })),
  });
  if (error) throw new Error("Unable to create order");
  const result = asRow(data);
  const orderId = readText(result, "orderId");
  const orderNumber = readDecimal(result, "orderNumber");
  if (!orderId || orderNumber === null) throw new Error("Unable to create order");
  return { orderId, orderNumber };
}

export async function confirmOrder(input: unknown): Promise<void> {
  const { shopId, client } = await ownerContext();
  const value = await orderIdSchema.validate(input, { strict: true, abortEarly: false });
  const { error } = await client.rpc("confirm_order_draft", {
    target_shop: shopId,
    target_draft: value.orderId,
  });
  if (error) {
    if (error.message.includes("insufficient_stock")) throw new InsufficientStockError();
    throw new Error("Unable to confirm order");
  }
}

export async function cancelOrder(input: unknown): Promise<void> {
  const { shopId, client } = await ownerContext();
  const value = await orderIdSchema.validate(input, { strict: true, abortEarly: false });
  const { error } = await client.rpc("cancel_order_draft", {
    target_shop: shopId,
    target_draft: value.orderId,
  });
  if (error) throw new Error("Unable to cancel order");
}
