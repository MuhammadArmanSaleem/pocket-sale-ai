import "server-only";
import { getAccountAccess } from "./access";
import { createClient } from "./server";
import { asRow, isRole, isTicketStatus, readList, readNumber, readText } from "./rows";
import { supportTicketSchema, supportReplySchema } from "../validation";
import type { SupportMessageSummary, SupportTicketSummary } from "../types";

async function ownerContext() {
  const access = await getAccountAccess();
  if (!access || access.role !== "owner") throw new Error("Access denied");
  return { shopId: access.shopId, client: await createClient() };
}

function parseMessage(value: unknown): SupportMessageSummary | null {
  const source = asRow(value);
  const id = readText(source, "id");
  const body = readText(source, "body");
  const authorRole = readText(source, "author_role");
  if (!id || body === null || !isRole(authorRole)) return null;
  return { id, body, authorRole, createdAt: readText(source, "created_at") ?? "" };
}

function parseTicket(value: unknown): SupportTicketSummary | null {
  const source = asRow(value);
  const id = readText(source, "id");
  const ticketNumber = readNumber(source, "ticket_number");
  const subject = readText(source, "subject");
  const status = readText(source, "status");
  if (!id || ticketNumber === null || !subject || !isTicketStatus(status)) return null;
  return {
    id,
    ticketNumber,
    shopId: readText(source, "shop_id"),
    subject,
    status,
    messages: readList(source, "support_messages")
      .map(parseMessage)
      .filter((message): message is SupportMessageSummary => message !== null),
  };
}

export async function listSupportTickets(): Promise<SupportTicketSummary[]> {
  const { shopId, client } = await ownerContext();
  const { data, error } = await client.from("support_tickets").select("id,ticket_number,subject,status,support_messages(id,body,author_role,created_at)").eq("shop_id", shopId).order("created_at", { ascending: false }).limit(50);
  if (error || !data) throw new Error("Unable to load support requests");
  return (data as unknown[]).map(parseTicket).filter((ticket): ticket is SupportTicketSummary => ticket !== null);
}
export async function createSupportTicket(input: unknown): Promise<string> {
  const { shopId, client } = await ownerContext();
  const value = await supportTicketSchema.validate(input, { strict: true, abortEarly: false });
  const { data, error } = await client.rpc("create_support_ticket", { target_shop: shopId, ticket_subject: value.subject.trim(), first_message: value.body.trim() });
  if (error || typeof data !== "string" || data.length === 0) throw new Error("Unable to create support request");
  return data;
}
export async function replyToSupportTicket(input: unknown): Promise<void> {
  const { shopId, client } = await ownerContext();
  const value = await supportReplySchema.validate(input, { strict: true, abortEarly: false });
  const { error } = await client.from("support_messages").insert({ shop_id: shopId, ticket_id: value.ticketId, author_role: "owner", body: value.body.trim() });
  if (error) throw new Error("Unable to send support reply");
}
