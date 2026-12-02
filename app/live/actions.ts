"use server";

import { revalidatePath } from "next/cache";
import { createProduct } from "@/lib/supabase/catalogue";
import type { ProductCreateInput, ProductCreateResult, SupportCreateResult } from "@/lib/types";

export async function saveShopDetailsAction(input: unknown): Promise<ProductCreateResult> {
  try {
    const { saveShopDetails } = await import("@/lib/supabase/shop");
    await saveShopDetails(input);
    revalidatePath("/live", "layout");
    return { ok: true };
  } catch {
    return { ok: false };
  }
}

export async function createProductAction(input: ProductCreateInput): Promise<ProductCreateResult> {
  try {
    await createProduct(input);
    revalidatePath("/live", "layout");
    return { ok: true };
  } catch {
    return { ok: false };
  }
}

export async function savePolicyAction(input: unknown): Promise<ProductCreateResult> {
  try {
    const { saveShopPolicy } = await import("@/lib/supabase/policies");
    await saveShopPolicy(input);
    revalidatePath("/live", "layout");
    return { ok: true };
  } catch {
    return { ok: false };
  }
}

export async function createSupportAction(input: unknown): Promise<SupportCreateResult> {
  try {
    const { createSupportTicket } = await import("@/lib/supabase/support");
    const ticketId = await createSupportTicket(input);
    revalidatePath("/live", "layout");
    return { ok: true, ticketId };
  } catch { return { ok: false }; }
}
export async function replySupportAction(input: unknown): Promise<ProductCreateResult> {
  try {
    const { replyToSupportTicket } = await import("@/lib/supabase/support");
    await replyToSupportTicket(input);
    revalidatePath("/live", "layout");
    return { ok: true };
  } catch { return { ok: false }; }
}

export async function replyConversationAction(input: unknown): Promise<ProductCreateResult> {
  try {
    const { replyToConversation } = await import("@/lib/supabase/conversations");
    await replyToConversation(input);
    revalidatePath("/live", "layout");
    return { ok: true };
  } catch { return { ok: false }; }
}

export async function setConversationHandlingAction(input: unknown): Promise<ProductCreateResult> {
  try {
    const { setConversationHandling } = await import("@/lib/supabase/conversations");
    await setConversationHandling(input);
    revalidatePath("/live", "layout");
    return { ok: true };
  } catch { return { ok: false }; }
}

export async function productVisibilityAction(input: unknown): Promise<ProductCreateResult> {
  try {
    const { setProductVisibility } = await import("@/lib/supabase/catalogue");
    await setProductVisibility(input);
    revalidatePath("/live", "layout");
    return { ok: true };
  } catch { return { ok: false }; }
}

export async function updateProductDetailsAction(input: unknown): Promise<ProductCreateResult> {
  try {
    const { updateProductDetails } = await import("@/lib/supabase/catalogue");
    await updateProductDetails(input);
    revalidatePath("/live", "layout");
    return { ok: true };
  } catch { return { ok: false }; }
}

export async function updateVariantAction(input: unknown): Promise<ProductCreateResult> {
  try {
    const { updateVariant } = await import("@/lib/supabase/catalogue");
    await updateVariant(input); revalidatePath("/live", "layout"); return { ok: true };
  } catch { return { ok: false }; }
}

export async function removeVariantAction(input: unknown): Promise<ProductCreateResult> {
  try { const { removeVariant } = await import("@/lib/supabase/catalogue"); await removeVariant(input); revalidatePath("/live", "layout"); return { ok: true }; }
  catch { return { ok: false }; }
}

export async function addVariantAction(input: unknown): Promise<ProductCreateResult> {
  try { const { addVariant } = await import("@/lib/supabase/catalogue"); await addVariant(input); revalidatePath("/live", "layout"); return { ok: true }; }
  catch { return { ok: false }; }
}
