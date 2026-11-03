import { timingSafeEqual } from "node:crypto";
import { createClient as createPrivilegedClient } from "@supabase/supabase-js";
import type { ConversationIngestInput } from "@/lib/types";
import { asRow, readBoolean, readText } from "@/lib/supabase/rows";
import { conversationIngestSchema } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 16 * 1024;

function hasValidSecret(request: Request, secret: string): boolean {
  const header = request.headers.get("authorization") ?? "";
  const prefix = "Bearer ";
  if (!header.startsWith(prefix)) return false;
  const provided = Buffer.from(header.slice(prefix.length), "utf8");
  const expected = Buffer.from(secret, "utf8");
  return provided.length === expected.length && timingSafeEqual(provided, expected);
}

function parseResult(value: unknown) {
  const source = asRow(value);
  const conversationId = readText(source, "conversationId");
  const messageId = readText(source, "messageId");
  const duplicate = readBoolean(source, "duplicate");
  if (!conversationId || !messageId || duplicate === null) return null;
  return { conversationId, messageId, duplicate };
}

// Contract for the future WhatsApp connection. Callers must send a canonical
// +92 phone number and a stable external message id for idempotency.
export async function POST(request: Request) {
  const secret = process.env.CONVERSATION_INGEST_SECRET;
  if (!secret) return Response.json({ error: "ingestion_unavailable" }, { status: 503 });
  if (!hasValidSecret(request, secret)) return Response.json({ error: "unauthorized" }, { status: 401 });

  const declaredLength = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(declaredLength) && declaredLength > MAX_BODY_BYTES) {
    return Response.json({ error: "payload_too_large" }, { status: 413 });
  }
  const raw = await request.text();
  if (Buffer.byteLength(raw, "utf8") > MAX_BODY_BYTES) {
    return Response.json({ error: "payload_too_large" }, { status: 413 });
  }

  let payload: unknown;
  try {
    payload = JSON.parse(raw);
  } catch {
    return Response.json({ error: "invalid_json" }, { status: 400 });
  }

  let value: ConversationIngestInput;
  try {
    value = await conversationIngestSchema.validate(payload, { abortEarly: false, stripUnknown: false });
  } catch {
    return Response.json({ error: "invalid_payload" }, { status: 400 });
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) return Response.json({ error: "ingestion_unavailable" }, { status: 503 });

  const client = createPrivilegedClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  const { data, error } = await client.rpc("ingest_conversation_message", {
    target_shop: value.shopId,
    incoming_phone: value.customerPhone,
    incoming_name: value.customerName,
    incoming_body: value.message.trim(),
    incoming_intent: value.intent,
    incoming_external_id: value.externalMessageId,
  });
  if (error) {
    console.error("Conversation ingestion failed", { code: error.code ?? "unknown" });
    return Response.json({ error: "ingestion_failed" }, { status: 500 });
  }
  const result = parseResult(data);
  if (!result) {
    console.error("Conversation ingestion returned an unexpected result");
    return Response.json({ error: "ingestion_failed" }, { status: 500 });
  }
  return Response.json(result, { status: result.duplicate ? 200 : 201 });
}
