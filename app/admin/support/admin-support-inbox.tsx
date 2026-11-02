"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import type { AdminSupportTicketView, TicketStatus } from "@/lib/types";
import { AdminSupportControls } from "../support-controls";
import { AdminTicketStatusSelect } from "./admin-ticket-status-select";

type Filter = "all" | TicketStatus;

const filters: readonly { value: Filter; labelKey: "viewAll" | "ticketOpen" | "ticketWaiting" | "ticketResolved" }[] = [
  { value: "all", labelKey: "viewAll" },
  { value: "open", labelKey: "ticketOpen" },
  { value: "waiting", labelKey: "ticketWaiting" },
  { value: "resolved", labelKey: "ticketResolved" },
];

const statusKey = { open: "ticketOpen", waiting: "ticketWaiting", resolved: "ticketResolved" } as const;

function isFilter(value: string): value is Filter {
  return value === "all" || value === "open" || value === "waiting" || value === "resolved";
}

function Inbox({
  tickets,
  selectedId,
  onSelect,
}: {
  tickets: readonly AdminSupportTicketView[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  const t = useTranslations();
  const selected = tickets.find((ticket) => ticket.id === selectedId) ?? null;
  const messages = selected ? selected.messages.slice().sort((a, b) => a.createdAt.localeCompare(b.createdAt)) : [];

  if (tickets.length === 0) return <p className="p-6 text-sm">{t("noSupportTickets")}</p>;

  return (
    <div className="surface grid overflow-hidden lg:grid-cols-[18rem_minmax(0,1fr)]">
      <ul className="border-b lg:max-h-[36rem] lg:overflow-y-auto lg:border-b-0 lg:border-e">
        {tickets.map((ticket) => {
          const active = ticket.id === selectedId;
          return (
            <li key={ticket.id} className="border-b last:border-b-0">
              <button
                type="button"
                onClick={() => onSelect(ticket.id)}
                aria-current={active ? "true" : undefined}
                className={cn(
                  "w-full p-4 text-start transition-colors hover:bg-muted/60",
                  active && "bg-secondary/70",
                )}
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="text-xs text-muted-foreground">#{ticket.ticketNumber}</span>
                  <span className="status-pill">{t(statusKey[ticket.status])}</span>
                </span>
                <span className="mt-2 block font-medium">{ticket.subject}</span>
                <span className="mt-1 block text-xs text-muted-foreground">{ticket.shopName}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <section className="p-5 lg:flex lg:min-h-[36rem] lg:flex-col lg:p-6" aria-live="polite">
        {selected ? (
          <article className="flex min-h-72 flex-col gap-4 lg:min-h-0 lg:flex-1">
            <header className="flex flex-wrap items-start justify-between gap-4 border-b pb-4">
              <h2 className="min-w-0 break-words">{selected.subject}</h2>
              <AdminTicketStatusSelect ticketId={selected.id} status={selected.status} />
            </header>
            <div className="grid flex-1 content-start gap-2 overflow-y-auto">
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={cn("conversation-bubble", message.authorRole === "admin" && "outgoing")}
                >
                  <p className="text-xs text-muted-foreground">{t(message.authorRole)}</p>
                  <p className="mt-1 whitespace-pre-wrap">{message.body}</p>
                </div>
              ))}
            </div>
            <div className="mt-auto">
              <AdminSupportControls ticketId={selected.id} />
            </div>
          </article>
        ) : (
          <div className="grid min-h-64 place-items-center text-center text-sm text-muted-foreground lg:min-h-[32rem]">
            <p>{t("selectQuery")}</p>
          </div>
        )}
      </section>
    </div>
  );
}

export function AdminSupportInbox({ tickets }: { tickets: readonly AdminSupportTicketView[] }) {
  const t = useTranslations();
  const [filter, setFilter] = useState<Filter>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  if (tickets.length === 0) return <p>{t("noSupportTickets")}</p>;

  const visible = filter === "all"
    ? tickets.filter((ticket) => ticket.status !== "resolved")
    : tickets.filter((ticket) => ticket.status === filter);

  return (
    <Tabs
      value={filter}
      onValueChange={(value) => {
        if (isFilter(value)) setFilter(value);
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
        <Inbox tickets={visible} selectedId={selectedId} onSelect={setSelectedId} />
      </TabsContent>
    </Tabs>
  );
}
