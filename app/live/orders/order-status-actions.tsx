"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { OrderSummary } from "@/lib/types";
import { cancelOrderAction, confirmOrderAction } from "../actions";

type PendingAction = "confirm" | "cancel";

type NoticeKey =
  | "orderConfirmedNote"
  | "orderCancelledNote"
  | "orderConfirmFailed"
  | "orderCancelFailed"
  | "orderInsufficientStock";

interface Notice {
  tone: "success" | "error";
  key: NoticeKey;
}

export function OrderStatusActions({ order }: { order: OrderSummary }) {
  const t = useTranslations();
  const router = useRouter();
  const [action, setAction] = useState<PendingAction | null>(null);
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);

  async function handleConfirm() {
    setPending(true);
    setNotice(null);
    const result = await confirmOrderAction({ orderId: order.id });
    setPending(false);
    setAction(null);
    if (result.ok) {
      setNotice({ tone: "success", key: "orderConfirmedNote" });
      router.refresh();
      return;
    }
    setNotice({
      tone: "error",
      key: result.reason === "insufficient_stock" ? "orderInsufficientStock" : "orderConfirmFailed",
    });
  }

  async function handleCancel() {
    setPending(true);
    setNotice(null);
    const result = await cancelOrderAction({ orderId: order.id });
    setPending(false);
    setAction(null);
    if (result.ok) {
      setNotice({ tone: "success", key: "orderCancelledNote" });
      router.refresh();
      return;
    }
    setNotice({ tone: "error", key: "orderCancelFailed" });
  }

  const confirming = action === "confirm";

  if (!notice && order.status !== "draft") return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
      <div className="min-w-0">
        {notice && (
          <p
            role={notice.tone === "error" ? "alert" : "status"}
            className={
              notice.tone === "error"
                ? "text-sm font-medium text-destructive"
                : "text-sm text-muted-foreground"
            }
          >
            {t(notice.key)}
          </p>
        )}
      </div>
      {order.status === "draft" && (
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" onClick={() => setAction("cancel")}>
            {t("cancelOrder")}
          </Button>
          <Button type="button" onClick={() => setAction("confirm")}>
            {t("confirmOrder")}
          </Button>
        </div>
      )}
      <Dialog
        open={action !== null}
        onOpenChange={(value) => {
          if (!value && !pending) setAction(null);
        }}
      >
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>{confirming ? t("confirmOrderTitle") : t("cancelOrderTitle")}</DialogTitle>
            <DialogDescription>
              {confirming ? t("confirmOrderDescription") : t("cancelOrderDescription")}
            </DialogDescription>
          </DialogHeader>
          <div className="form-actions">
            <Button
              type="button"
              variant="outline"
              onClick={() => setAction(null)}
              disabled={pending}
            >
              {t("close")}
            </Button>
            <Button
              type="button"
              variant={confirming ? "default" : "destructive"}
              onClick={confirming ? handleConfirm : handleCancel}
              disabled={pending}
              aria-busy={pending}
            >
              {confirming ? t("confirmOrder") : t("cancelOrder")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
