"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { ProvisionForm } from "../provision-form";

export function ProvisionOwnerDialog() {
  const t = useTranslations();
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button type="button">
          <Plus />
          {t("provisionOwnerTitle")}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="sr-only">{t("provisionOwnerTitle")}</DialogTitle>
          <DialogDescription className="sr-only">{t("provisionOwnerHint")}</DialogDescription>
        </DialogHeader>
        <ProvisionForm />
      </DialogContent>
    </Dialog>
  );
}
