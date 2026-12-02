"use client";

import { useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Search, Store } from "lucide-react";
import { Field } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { ShopStatusButton } from "../shop-status-button";
import type { AdminShopDirectoryEntry } from "@/lib/types";

export function ShopDirectory({ shops }: { shops: readonly AdminShopDirectoryEntry[] }) {
  const t = useTranslations();
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();
  const visible = needle
    ? shops.filter((shop) => [shop.name, shop.ownerName, shop.phone].some((value) => value.toLowerCase().includes(needle)))
    : shops;

  if (shops.length === 0) return <p>{t("noRecentShops")}</p>;

  return (
    <>
      <div className="mb-5 flex max-w-sm items-center gap-3">
        <Search className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <Field label={t("search")} type="search" value={query} onChange={(event) => setQuery(event.target.value)} />
        </div>
      </div>
      {visible.length === 0 ? (
        <p className="empty">{t("noResults")}</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((shop) => (
            <section key={shop.id} className="surface flex flex-col p-6">
              <div className="icon-tile mb-4">
                <Store />
              </div>
              <h2 className="break-words">{shop.name}</h2>
              <p className="mt-1 text-sm">{shop.ownerName}</p>
              <p className="mt-1 break-all text-xs" dir="ltr">
                <bdi>{shop.phone || "—"}</bdi>
              </p>
              <div className="my-4">
                <span className="status-pill">{t(shop.active ? "shopActive" : "shopSuspended")}</span>
              </div>
              <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t pt-4">
                <Button asChild variant="outline" size="sm">
                  <Link href={`/admin/support?shop=${shop.id}`}>
                    {t("viewQueries")} · {shop.queryCount}
                  </Link>
                </Button>
                <ShopStatusButton shopId={shop.id} shopName={shop.name} active={shop.active} />
              </div>
            </section>
          ))}
        </div>
      )}
    </>
  );
}
