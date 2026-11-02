import Link from "next/link";
import { redirect } from "next/navigation";
import * as yup from "yup";
import { getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/button";
import { Heading } from "@/components/shared";
import { getAccountAccess } from "@/lib/supabase/access";
import { listAdminShops } from "@/lib/supabase/admin-directory";
import { listAdminSupportTickets } from "@/lib/supabase/admin-support";
import { AdminSupportInbox } from "./admin-support-inbox";

export const dynamic = "force-dynamic";

export default async function AdminSupportPage({ searchParams }: { searchParams: Promise<{ shop?: string }> }) {
  const { shop } = await searchParams;
  if (shop && !yup.string().uuid().isValidSync(shop)) redirect("/admin/support");
  const access = await getAccountAccess();
  if (!access) redirect("/auth-check");
  if (access.role !== "admin") redirect("/entry");
  const t = await getTranslations();
  const [tickets, shops] = await Promise.all([listAdminSupportTickets(shop), listAdminShops()]);
  const selected = shop ? shops.find((item) => item.id === shop) : undefined;
  const shopNames = new Map<string, string>(shops.map((item): [string, string] => [item.id, item.name]));
  const view = tickets.map((ticket) => ({
    ...ticket,
    shopName: (ticket.shopId ? shopNames.get(ticket.shopId) : undefined) ?? "—",
  }));
  return (
    <>
      <Heading
        title={t("supportTitle")}
        subtitle={t("supportSub")}
        action={shop ? <Button asChild variant="outline"><Link href="/admin/support">{t("clearSearch")}</Link></Button> : undefined}
      />
      {selected && <p className="mb-4 text-sm">{t("shopName")}: <strong>{selected.name}</strong></p>}
      <AdminSupportInbox tickets={view} />
    </>
  );
}
