"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { ArrowLeft, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Empty, Heading, Money } from "@/components/shared";
import { orderStatusFilters } from "@/lib/data";
import { cn } from "@/lib/utils";
import type {
  ConversationOption,
  OrderStatus,
  OrderStockVariant,
  OrderSummary,
} from "@/lib/types";
import { NewOrderDialog } from "./new-order-dialog";
import { OrderStatusActions } from "./order-status-actions";

type StatusFilter = "all" | OrderStatus;

const statusKey = {
  draft: "orderDraft",
  confirmed: "orderConfirmed",
  cancelled: "orderCancelled",
} as const;

const statusVariant = {
  draft: "secondary",
  confirmed: "default",
  cancelled: "destructive",
} as const;

function isStatusFilter(value: string): value is StatusFilter {
  return value === "all" || value === "draft" || value === "confirmed" || value === "cancelled";
}

function formatOrderDate(locale: string, value: string | null): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString(locale === "ur" ? "ur-PK" : "en-PK", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function OwnerOrders({
  orders,
  variants,
  conversations,
  defaultDeliveryCharge,
}: {
  orders: readonly OrderSummary[];
  variants: readonly OrderStockVariant[];
  conversations: readonly ConversationOption[];
  defaultDeliveryCharge: number;
}) {
  const t = useTranslations();
  const locale = useLocale();
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const selected = orders.find((order) => order.id === selectedId) ?? null;
  const term = search.trim().toLowerCase();
  const visible = orders.filter((order) => {
    if (statusFilter !== "all" && order.status !== statusFilter) return false;
    if (!term) return true;
    return (
      order.customerName.toLowerCase().includes(term) ||
      order.customerPhone.toLowerCase().includes(term) ||
      String(order.orderNumber).includes(term)
    );
  });

  return (
    <>
      <Heading
        title={t("ordersTitle")}
        subtitle={t("ordersSub")}
        action={
          <NewOrderDialog
            variants={variants}
            conversations={conversations}
            defaultDeliveryCharge={defaultDeliveryCharge}
            onCreated={(orderId) => {
              setStatusFilter("all");
              setSearch("");
              setSelectedId(orderId);
            }}
          />
        }
      />
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1" role="group" aria-label={t("status")}>
          {orderStatusFilters.map((item) => (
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
        <div className="relative min-w-56 flex-1 sm:max-w-80">
          <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t("orderSearch")}
            aria-label={t("orderSearch")}
            className="ps-9"
          />
        </div>
      </div>

      {orders.length === 0 ? (
        <p className="surface p-6 text-sm">
          {t("noOrders")} {t("noOrdersSub")}
        </p>
      ) : (
        <section className="surface chat-grid overflow-hidden">
          <div className={cn("border-b md:border-b-0 md:border-e", selected && "hidden md:block")}>
            {visible.length === 0 ? (
              <Empty />
            ) : (
              <ul className="md:max-h-[36rem] md:overflow-y-auto">
                {visible.map((order) => {
                  const active = order.id === selectedId;
                  return (
                    <li key={order.id} className="border-b last:border-b-0">
                      <button
                        type="button"
                        onClick={() => setSelectedId(order.id)}
                        aria-current={active ? "true" : undefined}
                        className={cn(
                          "w-full p-5 text-start transition-colors hover:bg-muted/60",
                          active && "bg-secondary/70",
                        )}
                      >
                        <span className="flex items-start justify-between gap-3">
                          <span className="min-w-0">
                            <span className="block truncate font-medium">{order.customerName}</span>
                            <bdi className="block truncate text-xs text-muted-foreground">
                              {order.customerPhone}
                            </bdi>
                          </span>
                          <Badge variant={statusVariant[order.status]}>{t(statusKey[order.status])}</Badge>
                        </span>
                        <span className="mt-2 flex items-center justify-between gap-2 text-sm">
                          <span className="text-muted-foreground">
                            {t("orderNumber", { number: order.orderNumber })}
                          </span>
                          <Money value={order.total} />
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
              "p-5 md:flex md:min-h-[36rem] md:flex-col md:p-6",
              !selected && "hidden md:flex",
            )}
            aria-live="polite"
          >
            {selected ? (
              <article className="flex min-h-72 flex-col gap-5 md:min-h-0 md:flex-1">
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
                      <h2 className="min-w-0 break-words">{selected.customerName}</h2>
                      <bdi className="text-xs text-muted-foreground">{selected.customerPhone}</bdi>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-end gap-2">
                    <span className="status-pill">
                      {t("orderNumber", { number: selected.orderNumber })}
                    </span>
                    <Badge variant={statusVariant[selected.status]}>{t(statusKey[selected.status])}</Badge>
                  </div>
                </header>

                <dl className="grid gap-3 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-xs text-muted-foreground">{t("orderCreatedAt")}</dt>
                    <dd>{formatOrderDate(locale, selected.createdAt)}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">{t("orderConversation")}</dt>
                    <dd>
                      {selected.conversationId
                        ? t("orderLinkedConversation")
                        : t("orderNoConversation")}
                    </dd>
                  </div>
                  {selected.confirmedAt && (
                    <div>
                      <dt className="text-xs text-muted-foreground">{t("orderConfirmedAt")}</dt>
                      <dd>{formatOrderDate(locale, selected.confirmedAt)}</dd>
                    </div>
                  )}
                  {selected.cancelledAt && (
                    <div>
                      <dt className="text-xs text-muted-foreground">{t("orderCancelledAt")}</dt>
                      <dd>{formatOrderDate(locale, selected.cancelledAt)}</dd>
                    </div>
                  )}
                </dl>

                <section aria-labelledby="order-items-title" className="min-w-0">
                  <h3 id="order-items-title" className="mb-3 text-sm font-semibold">
                    {t("orderItems")}
                  </h3>
                  <div className="mobile-scroll rounded-lg border">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b text-xs text-muted-foreground">
                          <th className="p-3 text-start font-medium">{t("product")}</th>
                          <th className="p-3 text-start font-medium">{t("quantity")}</th>
                          <th className="p-3 text-end font-medium">{t("unitPrice")}</th>
                          <th className="p-3 text-end font-medium">{t("lineTotal")}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {selected.items.map((item) => (
                          <tr key={item.id} className="border-b last:border-b-0">
                            <td className="p-3">
                              <span className="block font-medium">{item.name}</span>
                              <span className="block text-xs text-muted-foreground">
                                {item.size} · {item.colour}
                              </span>
                            </td>
                            <td className="p-3">{item.quantity}</td>
                            <td className="p-3 text-end">
                              <Money value={item.unitPrice} />
                            </td>
                            <td className="p-3 text-end font-medium">
                              <Money value={item.lineTotal} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>

                <dl className="ms-auto grid w-full max-w-72 gap-2 text-sm">
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-muted-foreground">{t("subtotal")}</dt>
                    <dd>
                      <Money value={selected.subtotal} />
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-muted-foreground">{t("deliveryCharge")}</dt>
                    <dd>
                      <Money value={selected.deliveryCharge} />
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-4 border-t pt-2 font-semibold">
                    <dt>{t("total")}</dt>
                    <dd>
                      <Money value={selected.total} />
                    </dd>
                  </div>
                </dl>

                <OrderStatusActions key={selected.id} order={selected} />              </article>
            ) : (
              <div className="grid min-h-64 place-items-center text-center text-sm text-muted-foreground md:min-h-[28rem]">
                <p>{t("selectOrder")}</p>
              </div>
            )}
          </section>
        </section>
      )}
    </>
  );
}
