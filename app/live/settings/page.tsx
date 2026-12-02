import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { MessageCircle } from "lucide-react";
import { Heading } from "@/components/shared";
import { getAccountAccess } from "@/lib/supabase/access";
import { loadShopDetails } from "@/lib/supabase/shop";
import { loadShopPolicy } from "@/lib/supabase/policies";
import { ShopDetailsForm } from "../shop-details-form";
import { PolicyForm } from "../policy-form";
import { PasswordForm } from "@/app/account/password-form";

export const dynamic = "force-dynamic";

export default async function OwnerSettingsPage() {
  const access = await getAccountAccess();
  if (!access) redirect("/auth-check");
  if (access.role !== "owner") redirect("/entry");
  const t = await getTranslations();
  const [details, policy] = await Promise.all([loadShopDetails(), loadShopPolicy()]);
  return (
    <>
      <Heading title={t("settings")} subtitle={t("settingsSub")} />
      <div className="grid gap-6 lg:grid-cols-2">
        <ShopDetailsForm initial={details} />
        <PasswordForm title={t("changeLogin")} hint={t("changeLoginHint")} />
        <div className="lg:col-span-2">
          {policy ? (
            <PolicyForm initial={policy} fullWidth />
          ) : (
            <p className="surface p-6 text-sm">{t("policyMissing")}</p>
          )}
        </div>
        <section
          className="surface grid gap-3 p-6 lg:col-span-2"
          aria-labelledby="whatsapp-settings-title"
        >
          <div>
            <h2 id="whatsapp-settings-title">{t("connection")}</h2>
            <p className="mt-1 text-xs">{t("connectionUnavailable")}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="status-pill">
              <MessageCircle className="size-4" />
              {t("disconnected")}
            </span>
            <span className="text-xs text-muted-foreground">{t("connectionComingSoon")}</span>
          </div>
        </section>
      </div>
    </>
  );
}
