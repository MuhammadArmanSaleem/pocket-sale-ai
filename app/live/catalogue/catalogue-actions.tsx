"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ImportProducts } from "../import-products";
import { ProductForm } from "../product-form";

interface CatalogueActionsProps {
  openOnLoad?: boolean;
  closeHref?: string;
}

export function CatalogueActions({ openOnLoad = false, closeHref }: CatalogueActionsProps) {
  const t = useTranslations();
  const router = useRouter();
  const [open, setOpen] = useState(openOnLoad);

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (!next && closeHref) router.replace(closeHref, { scroll: false });
  }

  return (
    <div className="flex flex-wrap items-start gap-2">
      <ImportProducts />
      <Button type="button" onClick={() => handleOpenChange(true)}>
        <Plus />
        {t("addProduct")}
      </Button>
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>{t("addProduct")}</DialogTitle>
            <DialogDescription>{t("productHelp")}</DialogDescription>
          </DialogHeader>
          {open && <ProductForm onSaved={() => handleOpenChange(false)} />}
        </DialogContent>
      </Dialog>
    </div>
  );
}
