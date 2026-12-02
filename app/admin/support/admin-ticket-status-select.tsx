"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { adminStatusAction } from "../actions";
import type { TicketStatus } from "@/lib/types";

const statuses = ["open", "waiting", "resolved"] as const;
const statusKey = { open: "ticketOpen", waiting: "ticketWaiting", resolved: "ticketResolved" } as const;

function isTicketStatus(value: string): value is TicketStatus {
  return value === "open" || value === "waiting" || value === "resolved";
}

export function AdminTicketStatusSelect({ ticketId, status }: { ticketId: string; status: TicketStatus }) {
  const t = useTranslations();
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  async function change(value: string) {
    if (!isTicketStatus(value) || value === status) return;
    setPending(true);
    setFailed(false);
    try {
      const result = await adminStatusAction({ ticketId, status: value });
      if (result.ok) router.refresh();
      else setFailed(true);
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="grid justify-items-end gap-1">
      <Select value={status} onValueChange={change} disabled={pending}>
        <SelectTrigger aria-label={t("status")} className="w-40">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {statuses.map((value) => (
            <SelectItem key={value} value={value}>
              {t(statusKey[value])}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {failed && <p role="alert" className="text-xs">{t("saveFailed")}</p>}
    </div>
  );
}
