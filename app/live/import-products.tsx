"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ImportDialog } from "@/features/catalogue/import-dialog";
import { prepareLiveImport, saveLiveImport } from "@/lib/import-batch";
import type { Product } from "@/lib/types";
import { createProductAction } from "./actions";

export function ImportProducts() {
  const t = useTranslations(); const router = useRouter();
  const [open, setOpen] = useState(false); const [pending, setPending] = useState(false);
  const [status, setStatus] = useState<"invalid" | "success" | "partial" | null>(null);
  const [count, setCount] = useState(0);
  async function submit(products: Product[]) {
    setPending(true); setStatus(null); setCount(0);
    try {
      const items = await prepareLiveImport(products);
      if (!items) { setStatus("invalid"); return; }
      const result = await saveLiveImport(items, createProductAction);
      setCount(result.saved); setStatus(result.ok ? "success" : "partial");
      router.refresh();
    } catch { setStatus("partial"); }
    finally { setPending(false); }
  }
  return <div className="grid gap-2">
    <Button type="button" variant="outline" disabled={pending || status === "partial"} onClick={() => setOpen(true)}>
      <Upload />
      {t("importProducts")}
    </Button>
    {pending && <p role="status" className="text-xs">{t("liveImportPending")}</p>}
    {status === "invalid" && <p role="alert" className="text-xs">{t("liveImportInvalid")}</p>}
    {status === "success" && <p role="status" className="text-xs">{t("liveImportSuccess", { count })}</p>}
    {status === "partial" && <p role="alert" className="text-xs">{t("liveImportPartial", { count })}</p>}
    <ImportDialog open={open} setOpen={setOpen} hint={t("liveImportHint")} onImport={(products) => { void submit(products); }} />
  </div>;
}
