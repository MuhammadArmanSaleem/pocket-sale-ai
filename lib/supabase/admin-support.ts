import "server-only";
import { getAccountAccess } from "./access";
import { createClient } from "./server";
import { asRow, isRole, isTicketStatus, readList, readNumber, readText } from "./rows";
import { adminTicketStatusSchema, supportReplySchema } from "../validation";
import type { SupportMessageSummary, SupportTicketSummary } from "../types";

async function adminClient() {
  const access = await getAccountAccess();
  if (!access || access.role !== "admin") throw new Error("Access denied");
  return createClient();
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

export async function listAdminSupportTickets(shopId?: string): Promise<SupportTicketSummary[]> {
  const client = await adminClient();
  let query = client.from("support_tickets").select("id,ticket_number,shop_id,subject,status,support_messages(id,body,author_role,created_at)");
  if (shopId) query = query.eq("shop_id", shopId);
  const { data, error } = await query.order("created_at", { ascending: false }).limit(50);
  if (error || !data) throw new Error("Unable to load support tickets");
  return (data as unknown[]).map(parseTicket).filter((ticket): ticket is SupportTicketSummary => ticket !== null);
}
export async function adminReply(input: unknown) {
  const client = await adminClient();
  const value = await supportReplySchema.validate(input, { strict: true, abortEarly: false });
  const { data: ticket, error } = await client.from("support_tickets").select("id,shop_id").eq("id", value.ticketId).maybeSingle();
  if (error || !ticket) throw new Error("Ticket not found");
  const { error: insertError } = await client.from("support_messages").insert({ shop_id: ticket.shop_id, ticket_id: ticket.id, author_role: "admin", body: value.body.trim() });
  if (insertError) throw new Error("Unable to send reply");
}
export async function setAdminTicketStatus(input: unknown) {
  const client = await adminClient();
  const value = await adminTicketStatusSchema.validate(input, { strict: true, abortEarly: false });
  const { data, error } = await client.from("support_tickets").update({status:value.status}).eq("id",value.ticketId).select("id").maybeSingle();
  if (error || !data) throw new Error("Unable to update ticket");
}
