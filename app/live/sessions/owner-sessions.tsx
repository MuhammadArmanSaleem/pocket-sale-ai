"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { ArrowLeft, Search } from "lucide-react";
import { Empty, Choice, Heading } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  conversationHandlingFilters,
  conversationStatusFilters,
} from "@/lib/data";
import { conversationDisplayName, conversationInitials, conversationLastMessage } from "@/lib/conversation-format";
import { cn } from "@/lib/utils";
import type {
  ConversationHandling,
  ConversationStatus,
  ConversationSummary,
} from "@/lib/types";
import { setConversationHandlingAction } from "../actions";
import { ConversationReplyComposer } from "./conversation-reply-composer";

type StatusFilter = "all" | ConversationStatus;
type HandlingFilter = "all" | ConversationHandling;

function isStatusFilter(value: string): value is StatusFilter {
  return value === "all" || value === "open" || value === "closed";
}

function isHandlingFilter(value: string): value is HandlingFilter {
  return value === "all" || value === "ai" || value === "seller";
}

function TakeOverButton({ conversationId }: { conversationId: string }) {
  const t = useTranslations();
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  async function handleTakeOver() {
    setPending(true);
    setFailed(false);
    const result = await setConversationHandlingAction({ conversationId, handling: "seller" });
    setPending(false);
    if (!result.ok) {
      setFailed(true);
      return;
    }
    router.refresh();
  }

  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={handleTakeOver}
        disabled={pending}
        aria-busy={pending}
      >
        {t("takeOver")}
      </Button>
      {failed && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {t("takeOverFailed")}
        </p>
      )}
    </div>
  );
}

export function OwnerSessions({ conversations }: { conversations: readonly ConversationSummary[] }) {
  const t = useTranslations();
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [handlingFilter, setHandlingFilter] = useState<HandlingFilter>("all");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const selected = conversations.find((conversation) => conversation.id === selectedId) ?? null;
  const term = search.trim().toLowerCase();
  const handlingOptions = conversationHandlingFilters.map((item) => ({
    value: item.value,
    label: t(item.labelKey),
  }));
  const visible = conversations.filter((conversation) => {
    if (statusFilter !== "all" && conversation.status !== statusFilter) return false;
    if (handlingFilter !== "all" && conversation.handling !== handlingFilter) return false;
    if (!term) return true;
    return (
      conversation.customerName.toLowerCase().includes(term) ||
      conversation.customerPhone.toLowerCase().includes(term)
    );
  });

  return (
    <>
      <Heading title={t("sessionsTitle")} subtitle={t("sessionsSub")} />
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1" role="group" aria-label={t("status")}>
          {conversationStatusFilters.map((item) => (
            <Button
              key={item.value}
              type="button"
              size="sm"
              variant={statusFilter === item.value ? "secondary" : "ghost"}
              aria-pressed={statusFilter === item.value}
              onClick={() => {
                if (!isStatusFilter(item.value)) return;
                setStatusFilter(item.value);
                setSelectedId(null);
              }}
            >
              {t(item.labelKey)}
            </Button>
          ))}
        </div>
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <div className="relative min-w-48 flex-1">
            <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t("conversationSearch")}
              aria-label={t("conversationSearch")}
              className="ps-9"
            />
          </div>
          <Choice
            label={t("handling")}
            value={handlingFilter}
            onChange={(value) => {
              if (!isHandlingFilter(value)) return;
              setHandlingFilter(value);
              setSelectedId(null);
            }}
            options={handlingOptions}
          />
        </div>
      </div>

      {conversations.length === 0 ? (
        <p className="surface p-6 text-sm">
          {t("noConversations")} {t("noConversationsSub")}
        </p>
      ) : (
        <section className="surface chat-grid overflow-hidden">
          <div className={cn("border-b md:border-b-0 md:border-e", selected && "hidden md:block")}>
            {visible.length === 0 ? (
              <Empty />
            ) : (
              <ul className="md:max-h-[32rem] md:overflow-y-auto">
                {visible.map((conversation) => {
                  const active = conversation.id === selectedId;
                  const preview = conversationLastMessage(conversation);
                  return (
                    <li key={conversation.id} className="border-b last:border-b-0">
                      <button
                        type="button"
                        onClick={() => setSelectedId(conversation.id)}
                        aria-current={active ? "true" : undefined}
                        className={cn(
                          "w-full p-5 text-start transition-colors hover:bg-muted/60",
                          active && "bg-secondary/70",
                        )}
                      >
                        <span className="flex items-center gap-3">
                          <span className="icon-tile shrink-0">{conversationInitials(conversation)}</span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate font-medium">{conversationDisplayName(conversation)}</span>
                            <bdi className="block truncate text-xs text-muted-foreground">
                              {conversation.customerPhone}
                            </bdi>
                          </span>
                          <span className="status-pill">{t(conversation.handling)}</span>
                        </span>
                        <span className="mt-2 block truncate text-sm text-muted-foreground">
                          {preview}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
          <section
            className={cn(
              "p-5 md:flex md:min-h-[32rem] md:flex-col md:p-6",
              !selected && "hidden md:flex",
            )}
            aria-live="polite"
          >
            {selected ? (
              <article className="flex min-h-72 flex-col gap-4 md:min-h-0 md:flex-1">
                <header className="flex flex-wrap items-start justify-between gap-3 border-b pb-4">
                  <div className="flex min-w-0 items-center gap-2">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="md:hidden"
                      aria-label={t("back")}
                      onClick={() => setSelectedId(null)}
                    >
                      <ArrowLeft className="rtl:rotate-180" />
                    </Button>
                    <div className="min-w-0">
                      <h2 className="min-w-0 break-words">{conversationDisplayName(selected)}</h2>
                      <bdi className="text-xs text-muted-foreground">{selected.customerPhone}</bdi>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-end gap-2">
                    <span className="status-pill">
                      {t(selected.status === "open" ? "conversationOpen" : "conversationClosed")}
                    </span>
                    <span className="status-pill">{t(selected.handling)}</span>
                    {selected.handling === "ai" && <TakeOverButton conversationId={selected.id} />}
                  </div>
                </header>
                <div className="grid flex-1 content-start gap-3 overflow-y-auto">
                  {selected.messages.map((message) => {
                    const outgoing = message.sender !== "customer";
                    const senderKey =
                      message.sender === "customer"
                        ? "customer"
                        : message.sender === "ai"
                          ? "assistant"
                          : message.sender === "system"
                            ? "systemMessage"
                            : "you";
                    return (
                      <div
                        key={message.id}
                        className={cn("conversation-bubble", outgoing && "outgoing")}
                      >
                        <p className="text-xs font-semibold text-primary">{t(senderKey)}</p>
                        <p className="mt-1 whitespace-pre-wrap break-words">{message.body}</p>
                      </div>
                    );
                  })}
                </div>
                <div className="mt-auto">
                  <ConversationReplyComposer
                    key={selected.id}
                    conversationId={selected.id}
                  />
                </div>
              </article>
            ) : (
              <div className="grid min-h-64 place-items-center text-center text-sm text-muted-foreground md:min-h-[28rem]">
                <p>{t("selectConversation")}</p>
              </div>
            )}
          </section>
        </section>
      )}
    </>
  );
}
