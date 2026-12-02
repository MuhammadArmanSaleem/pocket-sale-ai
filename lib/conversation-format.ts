import type { ConversationSummary } from "./types";

export function conversationDisplayName(conversation: ConversationSummary): string {
  return conversation.customerName.trim() || conversation.customerPhone;
}

export function conversationInitials(conversation: ConversationSummary): string {
  const parts = conversation.customerName.trim().split(/\s+/).filter(Boolean).slice(0, 2);
  if (parts.length === 0) return conversation.customerPhone.slice(-2);
  return parts.map((part) => part[0]?.toUpperCase() ?? "").join("");
}

export function conversationLastMessage(conversation: ConversationSummary): string {
  return conversation.messages[conversation.messages.length - 1]?.body ?? "";
}
