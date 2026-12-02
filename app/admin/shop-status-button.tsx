"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { setShopStatusAction } from "./actions";

interface ShopStatusButtonProps {
  shopId: string;
  shopName: string;
  active: boolean;
}

export function ShopStatusButton({ shopId, shopName, active }: ShopStatusButtonProps) {
  const t = useTranslations();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [status, setStatus] = useState<"success" | "error" | null>(null);

  async function confirm() {
    setPending(true);
    setStatus(null);
    try {
      const result = await setShopStatusAction({ shopId, active: !active });
      setStatus(result.ok ? "success" : "error");
      if (result.ok) {
        setOpen(false);
        router.refresh();
      }
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="grid justify-items-end gap-2">
      <Dialog open={open} onOpenChange={(value) => { setOpen(value); if (!value) setStatus(null); }}>
        <DialogTrigger asChild>
          <Button type="button" variant={active ? "outline" : "default"} size="sm">
            {t(active ? "suspendShop" : "reactivateShop")}
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t(active ? "suspendShopTitle" : "reactivateShopTitle")}</DialogTitle>
            <DialogDescription>
              <bdi>{shopName}</bdi>
              {" — "}
              {t(active ? "suspendShopDescription" : "reactivateShopDescription")}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter showCloseButton={false}>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)} disabled={pending}>
              {t("cancel")}
            </Button>
            <Button type="button" variant={active ? "destructive" : "default"} onClick={confirm} disabled={pending}>
              {t(active ? "suspendShop" : "reactivateShop")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {status === "error" && <p role="alert" className="text-xs">{t("saveFailed")}</p>}
    </div>
  );
}
