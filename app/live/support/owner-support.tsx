"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { ArrowLeft } from "lucide-react";
import { Empty, Heading } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import type { SupportTicketSummary, TicketStatus } from "@/lib/types";
import { NewSupportQueryDialog } from "./new-support-query-dialog";
import { SupportReplyComposer } from "./support-reply-composer";

type Filter = "all" | TicketStatus;

const filters: readonly {
  value: Filter;
  labelKey: "viewAll" | "ticketOpen" | "ticketWaiting" | "ticketResolved";
}[] = [
  { value: "all", labelKey: "viewAll" },
  { value: "open", labelKey: "ticketOpen" },
  { value: "waiting", labelKey: "ticketWaiting" },
  { value: "resolved", labelKey: "ticketResolved" },
];

const statusKey = {
  open: "ticketOpen",
  waiting: "ticketWaiting",
  resolved: "ticketResolved",
} as const;

function isFilter(value: string): value is Filter {
  return value === "all" || value === "open" || value === "waiting" || value === "resolved";
}

export function OwnerSupport({ tickets }: { tickets: readonly SupportTicketSummary[] }) {
  const t = useTranslations();
  const [filter, setFilter] = useState<Filter>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const visible = filter === "all"
    ? tickets
    : tickets.filter((ticket) => ticket.status === filter);
  const selected = tickets.find((ticket) => ticket.id === selectedId) ?? null;
  const messages = selected
    ? selected.messages.slice().sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    : [];

  return (
    <>
      <Heading
        title={t("supportTitle")}
        subtitle={t("supportSub")}
        action={
          <NewSupportQueryDialog
            onCreated={(ticketId) => {
              setFilter("all");
              setSelectedId(ticketId);
            }}
          />
        }
      />
      <Tabs
        value={filter}
        onValueChange={(value) => {
          if (!isFilter(value)) return;
          setFilter(value);
          setSelectedId(null);
        }}
      >
        <TabsList className="h-auto w-full flex-wrap justify-start gap-1 bg-transparent p-0">
          {filters.map((item) => (
            <TabsTrigger
              key={item.value}
              value={item.value}
              className="h-auto flex-none rounded-lg px-4 py-2 data-[state=active]:bg-secondary data-[state=active]:text-primary data-[state=active]:shadow-none"
            >
              {t(item.labelKey)}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value={filter} className="mt-5">
          {tickets.length === 0 ? (
            <p className="surface p-6 text-sm">{t("noSupportTickets")}</p>
          ) : (
            <section className="surface chat-grid overflow-hidden">
              <div className={cn("border-b md:border-b-0 md:border-e", selected && "hidden md:block")}>
                {visible.length === 0 ? (
                  <Empty />
                ) : (
                  <ul className="md:max-h-[32rem] md:overflow-y-auto">
                    {visible.map((ticket) => {
                      const active = ticket.id === selectedId;
                      return (
                        <li key={ticket.id} className="border-b last:border-b-0">
                          <button
                            type="button"
                            onClick={() => setSelectedId(ticket.id)}
                            aria-current={active ? "true" : undefined}
                            className={cn(
                              "w-full p-5 text-start transition-colors hover:bg-muted/60",
                              active && "bg-secondary/70",
                            )}
                          >
                            <span className="flex items-center justify-between gap-2">
                              <span className="text-xs text-muted-foreground">
                                #<bdi>{ticket.ticketNumber}</bdi>
                              </span>
                              <span className="status-pill">{t(statusKey[ticket.status])}</span>
                            </span>
                            <span className="mt-2 block font-medium">{ticket.subject}</span>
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
                    <header className="flex flex-wrap items-center justify-between gap-3 border-b pb-4">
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
                        <h2 className="min-w-0 break-words">{selected.subject}</h2>
                      </div>
                      <span className="status-pill">{t(statusKey[selected.status])}</span>
                    </header>
                    <div className="grid flex-1 content-start gap-3 overflow-y-auto">
                      {messages.map((message) => (
                        <div
                          key={message.id}
                          className={cn(
                            "conversation-bubble",
                            message.authorRole === "owner" && "outgoing",
                          )}
                        >
                          <p className="text-xs font-semibold text-primary">
                            {t(message.authorRole === "admin" ? "supportTeam" : "owner")}
                          </p>
                          <p className="mt-1 whitespace-pre-wrap break-words">{message.body}</p>
                        </div>
                      ))}
                    </div>
                    <div className="mt-auto">
                      <SupportReplyComposer key={selected.id} ticketId={selected.id} />
                    </div>
                  </article>
                ) : (
                  <div className="grid min-h-64 place-items-center text-center text-sm text-muted-foreground md:min-h-[28rem]">
                    <p>{t("selectQuery")}</p>
                  </div>
                )}
              </section>
            </section>
          )}
        </TabsContent>
      </Tabs>
    </>
  );
}
