import "server-only";
import { CONVERSATION_PAGE_SIZE } from "../constants";
import type {
  ConversationActivityPoint,
  ConversationMessageSummary,
  ConversationOption,
  ConversationSummary,
} from "../types";
import { conversationHandlingSchema, conversationReplySchema } from "../validation";
import { getAccountAccess } from "./access";
import {
  asRow,
  isConversationHandling,
  isConversationIntent,
  isConversationSender,
  isConversationStatus,
  readList,
  readNumber,
  readText,
} from "./rows";
import { createClient } from "./server";

export const conversationSelectColumns =
  "id,customer_name,customer_phone,status,handling,intent,last_message_at,created_at,conversation_messages(id,body,sender,created_at)";

async function ownerContext() {
  const access = await getAccountAccess();
  if (!access || access.role !== "owner") throw new Error("Access denied");
  return { shopId: access.shopId, client: await createClient() };
}

export function parseConversationMessage(value: unknown): ConversationMessageSummary | null {
  const source = asRow(value);
  const id = readText(source, "id");
  const body = readText(source, "body");
  const sender = readText(source, "sender");
  if (!id || body === null || !isConversationSender(sender)) return null;
  return { id, body, sender, createdAt: readText(source, "created_at") ?? "" };
}

export function parseConversation(value: unknown): ConversationSummary | null {
  const source = asRow(value);
  const id = readText(source, "id");
  const customerPhone = readText(source, "customer_phone");
  const status = readText(source, "status");
  const handling = readText(source, "handling");
  const intent = readText(source, "intent");
  if (!id || !customerPhone || !isConversationStatus(status) || !isConversationHandling(handling) || !isConversationIntent(intent)) {
    return null;
  }
  return {
    id,
    customerName: readText(source, "customer_name") ?? "",
    customerPhone,
    status,
    handling,
    intent,
    lastMessageAt: readText(source, "last_message_at") ?? "",
    createdAt: readText(source, "created_at") ?? "",
    messages: readList(source, "conversation_messages")
      .map(parseConversationMessage)
      .filter((message): message is ConversationMessageSummary => message !== null)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
  };
}

export function parseConversationActivity(value: unknown): ConversationActivityPoint | null {
  const source = asRow(value);
  const day = readText(source, "day");
  const count = readNumber(source, "message_count");
  if (!day || count === null) return null;
  return { day, count };
}

export async function listConversations(): Promise<ConversationSummary[]> {
  const { shopId, client } = await ownerContext();
  const { data, error } = await client
    .from("conversations")
    .select(conversationSelectColumns)
    .eq("shop_id", shopId)
    .order("last_message_at", { ascending: false })
    .limit(CONVERSATION_PAGE_SIZE);
  if (error || !data) throw new Error("Unable to load conversations");
  return (data as unknown[])
    .map(parseConversation)
    .filter((conversation): conversation is ConversationSummary => conversation !== null);
}

export async function replyToConversation(input: unknown): Promise<void> {
  const { shopId, client } = await ownerContext();
  const value = await conversationReplySchema.validate(input, { strict: true, abortEarly: false });
  const { error } = await client.from("conversation_messages").insert({
    shop_id: shopId,
    conversation_id: value.conversationId,
    sender: "seller",
    body: value.body.trim(),
  });
  if (error) throw new Error("Unable to send reply");
}

export async function setConversationHandling(input: unknown): Promise<void> {
  const { shopId, client } = await ownerContext();
  const value = await conversationHandlingSchema.validate(input, { strict: true, abortEarly: false });
  const { data, error } = await client
    .from("conversations")
    .update({ handling: value.handling })
    .eq("shop_id", shopId)
    .eq("id", value.conversationId)
    .select("id")
    .maybeSingle();
  if (error || !data) throw new Error("Unable to update conversation handling");
}

export async function getConversationActivity(): Promise<ConversationActivityPoint[]> {
  const { shopId, client } = await ownerContext();
  const { data, error } = await client.rpc("owner_conversation_activity", { target_shop: shopId });
  if (error || !Array.isArray(data)) throw new Error("Unable to load conversation activity");
  return (data as unknown[])
    .map(parseConversationActivity)
    .filter((point): point is ConversationActivityPoint => point !== null);
}

export async function listConversationOptions(): Promise<ConversationOption[]> {
  const { shopId, client } = await ownerContext();
  const { data, error } = await client
    .from("conversations")
    .select("id,customer_name,customer_phone")
    .eq("shop_id", shopId)
    .order("last_message_at", { ascending: false })
    .limit(CONVERSATION_PAGE_SIZE);
  if (error || !data) throw new Error("Unable to load conversations");
  return (data as unknown[]).flatMap((value) => {
    const source = asRow(value);
    const id = readText(source, "id");
    const phone = readText(source, "customer_phone");
    if (!id || !phone) return [];
    return [{ id, customerName: readText(source, "customer_name") ?? "", customerPhone: phone }];
  });
}
