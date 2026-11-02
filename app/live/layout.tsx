import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { DashboardShell } from "@/components/dashboard-shell";
import { ownerDashboardNavigation } from "@/lib/data";
import { getAccountAccess } from "@/lib/supabase/access";
import { createClient } from "@/lib/supabase/server";
import type { RootLayoutProps } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function LiveLayout({ children }: RootLayoutProps) {
  const access = await getAccountAccess();
  if (!access) redirect("/auth-check");
  if (access.role !== "owner") redirect("/entry");
  const t = await getTranslations();
  const supabase = await createClient();
  const { data } = await supabase.from("shops").select("name").eq("id", access.shopId).maybeSingle();
  const shopName = typeof data?.name === "string" && data.name.trim() ? data.name : t("workspace");
  return (
    <DashboardShell role="owner" workspaceName={shopName} workspaceLabel={t("workspace")} navigation={ownerDashboardNavigation}>
      {children}
    </DashboardShell>
  );
}
