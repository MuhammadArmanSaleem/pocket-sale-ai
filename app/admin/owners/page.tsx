import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Heading } from "@/components/shared";
import { getAccountAccess } from "@/lib/supabase/access";
import { listAdminShops } from "@/lib/supabase/admin-directory";
import { ProvisionOwnerDialog } from "./provision-owner-dialog";
import { ShopDirectory } from "./shop-directory";

export const dynamic = "force-dynamic";

export default async function AdminOwnersPage() {
  const access = await getAccountAccess();
  if (!access) redirect("/auth-check");
  if (access.role !== "admin") redirect("/entry");
  const t = await getTranslations();
  const shops = await listAdminShops();
  return (
    <>
      <Heading
        title={t("ownersTitle")}
        subtitle={t("ownersSub")}
        action={<ProvisionOwnerDialog />}
      />
      <section aria-label={t("owners")}>
        <ShopDirectory shops={shops} />
        <p className="mt-4 text-xs">{t("adminListLimit")}</p>
      </section>
    </>
  );
}
