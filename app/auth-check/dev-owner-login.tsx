"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { devOwnerSignIn } from "./actions";

export function DevOwnerLogin() {
  const t = useTranslations();
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  async function enter() {
    setPending(true);
    setFailed(false);
    const result = await devOwnerSignIn();
    if (!result.ok) {
      setFailed(true);
      setPending(false);
      return;
    }
    router.replace("/entry");
    router.refresh();
  }
  return (
    <div data-dev-owner-login="true" className="mt-6 grid gap-3 border-t pt-5">
      <p className="text-xs font-semibold text-destructive">{t("developmentOnly")}</p>
      <p className="text-xs">{t("devOwnerLoginHint")}</p>
      <Button type="button" variant="outline" className="min-h-11 w-full" disabled={pending} aria-busy={pending} onClick={enter}>
        {pending ? t("signingIn") : t("devOwnerLogin")}
      </Button>
      {failed && <p role="alert" className="text-sm font-medium text-destructive">{t("devOwnerLoginFailed")}</p>}
    </div>
  );
}
