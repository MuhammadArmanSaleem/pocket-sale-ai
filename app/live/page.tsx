import Link from "next/link";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { ArrowRight, LifeBuoy, Package, Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Heading } from "@/components/shared";
import { activityBars, ownerOverviewMetrics, previewSessions } from "@/lib/data";
import { getAccountAccess } from "@/lib/supabase/access";
import { getOwnerOverview } from "@/lib/supabase/overview";

export const dynamic = "force-dynamic";

export default async function OwnerOverviewPage() {
  const access = await getAccountAccess();
  if (!access) redirect("/auth-check");
  if (access.role !== "owner") redirect("/entry");
  const t = await getTranslations();
  const overview = await getOwnerOverview();
  const values: Record<(typeof ownerOverviewMetrics)[number]["key"], number> = {
    activeProducts: overview.products.visible,
    hiddenProducts: overview.products.hidden,
    lowStockVariants: overview.variants.lowStock,
    openQueries: overview.support.open + overview.support.waiting,
  };
  return (
    <>
      <Heading
        title={t("overviewTitle")}
        subtitle={t("overviewSub")}
        action={<Button asChild><Link href="/live/catalogue?add=1"><Plus />{t("addProduct")}</Link></Button>}
      />
      <div className="metric-grid">
        {ownerOverviewMetrics.map((metric) => (
          <div className="surface p-5" key={metric.key}>
            <div className="text-xs text-muted-foreground">{t(metric.key)}</div>
            <div className="stat-value">{values[metric.key]}</div>
            <p className="mt-2 text-xs text-muted-foreground">
              {t(metric.captionKey, { limit: overview.lowStockLimit })}
            </p>
          </div>
        ))}
      </div>
      <div className="workspace-grid">
        <section className="surface overflow-hidden" aria-labelledby="activity-title">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b p-5">
            <h2 id="activity-title">{t("activity")}</h2>
            <Badge variant="secondary">{t("sample")}</Badge>
          </div>
          <div className="p-6">
            <div className="flex h-48 items-end gap-3 border-b" aria-label={`${t("activity")} — ${t("week")}`}>
              {activityBars.map((bar) => (
                <div key={bar.day} className="flex min-w-0 flex-1 flex-col items-center justify-end gap-3">
                  <div
                    className={`w-full rounded-t-md ${bar.day === "sun" ? "bg-primary" : "bg-primary/20"}`}
                    style={{ height: `${bar.count * 4}px` }}
                  />
                  <span className="pb-2 text-xs text-muted-foreground">{t(bar.day)}</span>
                </div>
              ))}
            </div>
            <p className="mt-5 text-xs">{t("activitySampleHint")}</p>
          </div>
        </section>
        <section className="surface" aria-labelledby="attention-title">
          <div className="border-b p-5"><h2 id="attention-title">{t("attention")}</h2></div>
          <Link href="/live/catalogue?status=low" className="info-row hover:bg-muted">
            <div className="icon-tile"><Package /></div>
            <div className="min-w-0 flex-1">
              <h2 className="text-sm">{t("lowStockCount", { count: overview.variants.lowStock })}</h2>
              <p className="text-xs">{t("lowStockRealSub", { limit: overview.lowStockLimit })}</p>
            </div>
            <ArrowRight className="size-4 text-muted-foreground rtl:rotate-180" />
          </Link>
          <Link href="/live/catalogue?status=hidden" className="info-row hover:bg-muted">
            <div className="icon-tile"><Package /></div>
            <div className="min-w-0 flex-1">
              <h2 className="text-sm">{t("hiddenCount", { count: overview.products.hidden })}</h2>
              <p className="text-xs">{t("hiddenRealSub")}</p>
            </div>
            <ArrowRight className="size-4 text-muted-foreground rtl:rotate-180" />
          </Link>
          <Link href="/live/support" className="info-row hover:bg-muted">
            <div className="icon-tile"><LifeBuoy /></div>
            <div className="min-w-0 flex-1">
              <h2 className="text-sm">{t("openQueriesCount", { count: overview.support.open + overview.support.waiting })}</h2>
              <p className="text-xs">{t("openQueriesRealSub")}</p>
            </div>
            <ArrowRight className="size-4 text-muted-foreground rtl:rotate-180" />
          </Link>
        </section>
      </div>
      <section className="surface mt-6" aria-labelledby="recent-conversations-title">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b p-5">
          <div>
            <h2 id="recent-conversations-title">{t("recent")}</h2>
            <p className="mt-1 text-xs">{t("recentConversationsSampleHint")}</p>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="secondary">{t("sample")}</Badge>
            <Button type="button" variant="ghost" size="sm" disabled>
              {t("viewAll")}
              <ArrowRight className="rtl:rotate-180" />
            </Button>
          </div>
        </div>
        {previewSessions.map((session) => (
          <div key={session.id} className="info-row">
            <div className="icon-tile">{session.initials}</div>
            <div className="min-w-0 flex-1">
              <h2 className="text-sm">{session.name}</h2>
              <p className="text-xs">{t(session.intent)}</p>
            </div>
            <span className="status-pill">{t(session.mode)}</span>
          </div>
        ))}
      </section>
    </>
  );
}
