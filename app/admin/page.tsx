import Link from "next/link";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { ArrowRight, ClipboardList, LifeBuoy, Plus, Store, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Heading } from "@/components/shared";
import { getAccountAccess } from "@/lib/supabase/access";
import { getAdminOverview } from "@/lib/supabase/overview";

export const dynamic = "force-dynamic";

type AdminMetricKey = "shops" | "activeShops" | "openQueries" | "resolvedQueries";

export default async function AdminOverviewPage() {
  const access = await getAccountAccess();
  if (!access) redirect("/auth-check");
  if (access.role !== "admin") redirect("/entry");
  const t = await getTranslations();
  const overview = await getAdminOverview();
  const metrics: Array<{ key: AdminMetricKey; value: number }> = [
    { key: "shops", value: overview.shops.total },
    { key: "activeShops", value: overview.shops.active },
    { key: "openQueries", value: overview.tickets.open + overview.tickets.waiting },
    { key: "resolvedQueries", value: overview.tickets.resolved },
  ];
  return (
    <>
      <Heading
        title={t("adminTitle")}
        subtitle={t("adminSub")}
        action={<Button asChild><Link href="/admin/owners"><Plus />{t("provisionOwnerTitle")}</Link></Button>}
      />
      <div className="metric-grid">
        {metrics.map((metric) => (
          <div className="surface p-5" key={metric.key}>
            <div className="text-xs text-muted-foreground">{t(metric.key)}</div>
            <div className="stat-value">{metric.value}</div>
          </div>
        ))}
      </div>
      <div className="workspace-grid">
        <section className="surface overflow-hidden" aria-labelledby="admin-open-queries">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b p-5">
            <h2 id="admin-open-queries">{t("openQueries")}</h2>
            <Badge variant="secondary">{overview.tickets.open + overview.tickets.waiting}</Badge>
          </div>
          {overview.openTickets.length === 0 ? <p className="p-5">{t("noSupportTickets")}</p> : overview.openTickets.map((ticket) => (
            <Link key={ticket.id} href={`/admin/support?shop=${ticket.shopId}`} className="info-row hover:bg-muted">
              <div className="icon-tile"><LifeBuoy /></div>
              <div className="min-w-0 flex-1">
                <h2 className="text-sm">{ticket.subject}</h2>
                <p className="text-xs">{ticket.shopName || "—"}</p>
              </div>
              <ArrowRight className="size-4 text-muted-foreground rtl:rotate-180" />
            </Link>
          ))}
          <div className="border-t p-3">
            <Button asChild variant="ghost" size="sm">
              <Link href="/admin/support">{t("viewAll")}<ArrowRight className="rtl:rotate-180" /></Link>
            </Button>
          </div>
        </section>
        <section className="surface" aria-labelledby="admin-attention">
          <div className="border-b p-5"><h2 id="admin-attention">{t("attention")}</h2></div>
          <Link href="/admin/support" className="info-row hover:bg-muted">
            <div className="icon-tile"><LifeBuoy /></div>
            <div className="min-w-0 flex-1">
              <h2 className="text-sm">{t("openQueriesCount", { count: overview.tickets.open })}</h2>
              <p className="text-xs">{t("openQueriesRealSub")}</p>
            </div>
            <ArrowRight className="size-4 text-muted-foreground rtl:rotate-180" />
          </Link>
          <Link href="/admin/support" className="info-row hover:bg-muted">
            <div className="icon-tile"><ClipboardList /></div>
            <div className="min-w-0 flex-1">
              <h2 className="text-sm">{t("waitingOwnerCount", { count: overview.tickets.waiting })}</h2>
              <p className="text-xs">{t("waitingOwnerSub")}</p>
            </div>
            <ArrowRight className="size-4 text-muted-foreground rtl:rotate-180" />
          </Link>
          <Link href="/admin/owners" className="info-row hover:bg-muted">
            <div className="icon-tile"><Store /></div>
            <div className="min-w-0 flex-1">
              <h2 className="text-sm">{t("suspendedShopsCount", { count: overview.shops.suspended })}</h2>
              <p className="text-xs">{t("suspendedShopsSub")}</p>
            </div>
            <ArrowRight className="size-4 text-muted-foreground rtl:rotate-180" />
          </Link>
        </section>
      </div>
      <section className="surface mt-6" aria-labelledby="admin-recent-shops">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b p-5">
          <h2 id="admin-recent-shops">{t("recentShops")}</h2>
          <Button asChild variant="ghost" size="sm">
            <Link href="/admin/owners">{t("viewAll")}<ArrowRight className="rtl:rotate-180" /></Link>
          </Button>
        </div>
        {overview.recentShops.length === 0 ? <p className="p-5">{t("noRecentShops")}</p> : overview.recentShops.map((shop) => (
          <Link key={shop.id} href={`/admin/support?shop=${shop.id}`} className="info-row hover:bg-muted">
            <div className="icon-tile"><Users /></div>
            <div className="min-w-0 flex-1">
              <h2 className="text-sm">{shop.name}</h2>
              <p className="text-xs">{shop.ownerName}{shop.phone ? ` · ${shop.phone}` : ""}</p>
            </div>
            <span className="status-pill">{t(shop.active ? "shopActive" : "shopSuspended")}</span>
          </Link>
        ))}
      </section>
    </>
  );
}
