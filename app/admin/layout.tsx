import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { DashboardShell } from "@/components/dashboard-shell";
import { adminDashboardNavigation } from "@/lib/data";
import { getAccountAccess } from "@/lib/supabase/access";
import type { RootLayoutProps } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: RootLayoutProps) {
  const access = await getAccountAccess();
  if (!access) redirect("/auth-check");
  if (access.role !== "admin") redirect("/entry");
  const t = await getTranslations();
  return (
    <DashboardShell role="admin" workspaceName={t("admin")} workspaceLabel={t("adminWorkspace")} navigation={adminDashboardNavigation}>
      {children}
    </DashboardShell>
  );
}
