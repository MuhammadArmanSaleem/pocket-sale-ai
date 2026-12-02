import { createClient } from "@/lib/supabase/client";
import { asRow, isTicketStatus, readBoolean, readList, readNumber, readText } from "@/lib/supabase/rows";
import type { Product, Shop, Ticket, Session } from "@/lib/types";

/**
 * Supabase Data Services for PocketSale Dashboard UI
 */

export async function getShopData(): Promise<{ shop: Shop | null; products: Product[]; tickets: Ticket[]; sessions: Session[] }> {
  const supabase = createClient();

  // Fetch current user / shop
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    // Return empty or fallback mock state if not authenticated
    return { shop: null, products: [], tickets: [], sessions: [] };
  }

  // Fetch shop for owner
  const { data: shopData } = await supabase
    .from("shops")
    .select("*")
    .eq("owner_user_id", user.id)
    .single();

  const shop: Shop | null = shopData ? {
    id: shopData.id,
    name: shopData.name,
    owner: shopData.business_phone || user.email || "Owner",
    email: user.email || "",
    connected: shopData.is_active ?? true,
  } : null;

  const shopId = shopData?.id;

  // Fetch products and variants if shop exists
  let products: Product[] = [];
  if (shopId) {
    const { data: prodData } = await supabase
      .from("products")
      .select("*, product_variants(*)")
      .eq("shop_id", shopId);

    if (prodData) {
      products = prodData.map((value: unknown) => {
        const p = asRow(value);
        return {
          id: readText(p, "id") ?? "",
          name: readText(p, "name") ?? "",
          category: readText(p, "category") ?? "",
          description: readText(p, "description") ?? "",
          visible: readBoolean(p, "is_visible") ?? true,
          photos: [],
          variants: readList(p, "product_variants").map((variant) => {
            const v = asRow(variant);
            return {
              id: readText(v, "id") ?? "",
              size: readText(v, "size") ?? "",
              colour: readText(v, "colour") ?? "",
              price: readNumber(v, "unit_price") ?? 0,
              stock: readNumber(v, "stock_quantity") ?? 0,
            };
          }),
        };
      });
    }
  }

  // Fetch support tickets
  let tickets: Ticket[] = [];
  if (shopId) {
    const { data: tickData } = await supabase
      .from("support_tickets")
      .select("*, support_messages(*)")
      .eq("shop_id", shopId);

    if (tickData) {
      tickets = tickData.map((value: unknown) => {
        const t = asRow(value);
        const status = readText(t, "status");
        return {
          id: readText(t, "id") ?? "",
          shopId: readText(t, "shop_id") ?? "",
          subject: readText(t, "subject") ?? "",
          status: isTicketStatus(status) ? status : "open",
          messages: readList(t, "support_messages").map((message) => {
            const m = asRow(message);
            return {
              id: readText(m, "id") ?? "",
              sender: readText(m, "author_role") === "owner" ? "owner" : "admin",
              text: readText(m, "body") ?? "",
            };
          }),
        };
      });
    }
  }

  return {
    shop,
    products,
    tickets,
    sessions: [], // Sessions can remain simulated or populated if table exists
  };
}

export async function addProductToSupabase(shopId: string, product: Omit<Product, "id">) {
  const supabase = createClient();
  const { data: newProd, error: prodError } = await supabase
    .from("products")
    .insert({
      shop_id: shopId,
      name: product.name,
      category: product.category,
      description: product.description,
      is_visible: product.visible,
    })
    .select()
    .single();

  if (prodError || !newProd) throw prodError || new Error("Failed to create product");

  if (product.variants && product.variants.length > 0) {
    const variantRows = product.variants.map((v) => ({
      shop_id: shopId,
      product_id: newProd.id,
      size: v.size,
      colour: v.colour,
      unit_price: v.price,
      stock_quantity: v.stock,
    }));

    const { error: varError } = await supabase.from("product_variants").insert(variantRows);
    if (varError) throw varError;
  }

  return newProd.id;
}

export async function createSupportTicketInSupabase(shopId: string, subject: string, initialMessage: string) {
  const supabase = createClient();
  const { data: ticket, error: tickError } = await supabase
    .from("support_tickets")
    .insert({
      shop_id: shopId,
      subject,
      status: "open",
    })
    .select()
    .single();

  if (tickError || !ticket) throw tickError || new Error("Failed to create ticket");

  const { error: msgError } = await supabase.from("support_messages").insert({
    shop_id: shopId,
    ticket_id: ticket.id,
    author_role: "owner",
    body: initialMessage,
  });

  if (msgError) throw msgError;
  return ticket.id;
}
