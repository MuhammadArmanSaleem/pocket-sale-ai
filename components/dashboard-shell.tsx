"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { ChevronRight, Leaf, LogOut, Menu, Store } from "lucide-react";
import { Brand } from "@/components/brand";
import { LanguageSelector } from "@/components/language-selector";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { navigationIcons } from "@/lib/data";
import { signOut } from "@/app/auth-check/actions";
import type { DashboardNavigationItem, Role } from "@/lib/types";

interface DashboardShellProps {
  role: Role;
  workspaceName: string;
  workspaceLabel: string;
  navigation: readonly DashboardNavigationItem[];
  children: ReactNode;
}

function isCurrent(pathname: string, href: string) {
  const overview = href.split("/").filter(Boolean).length === 1;
  return overview ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
}

export function DashboardShell({ role, workspaceName, workspaceLabel, navigation, children }: DashboardShellProps) {
  const t = useTranslations();
  const locale = useLocale();
  const pathname = usePathname();
  const [mobile, setMobile] = useState(false);
  const current =
    navigation.find((item) => !item.disabled && isCurrent(pathname, item.href)) ??
    navigation[0];

  const nav = (
    <nav aria-label={t("navigation")} className="space-y-1">
      {navigation.map((item) => {
        const Icon = navigationIcons[item.icon];
        const active = !item.disabled && isCurrent(pathname, item.href);
        if (item.disabled) {
          return (
            <span
              key={item.href}
              aria-disabled="true"
              title={t("comingSoon")}
              className="sidebar-link cursor-not-allowed opacity-60"
            >
              <Icon className="size-5" />
              <span className="min-w-0 flex-1 truncate">{t(item.labelKey)}</span>
              <span className="rounded-md bg-muted px-1.5 py-0.5 text-[0.65rem] text-muted-foreground">
                {t("comingSoon")}
              </span>
            </span>
          );
        }
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`sidebar-link ${active ? "selected" : ""}`}
            onClick={() => setMobile(false)}
          >
            <Icon className="size-5" />
            {t(item.labelKey)}
          </Link>
        );
      })}
    </nav>
  );

  const workspaceCard = (
    <div className="rounded-xl border bg-card p-3">
      <div className="flex items-center gap-3">
        <Store className="size-5 shrink-0 text-primary" />
        <div className="min-w-0">
          <b className="block truncate text-sm">{workspaceName}</b>
          <p className="truncate text-xs">{workspaceLabel}</p>
        </div>
      </div>
    </div>
  );

  const signOutForm = (
    <form action={signOut}>
      <Button type="submit" variant="ghost" className="w-full justify-start">
        <LogOut />
        {t("signOutReal")}
      </Button>
    </form>
  );

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-dvh flex-col border-e bg-sidebar px-5 py-8 lg:flex">
        <Brand />
        <div className="my-8">{workspaceCard}</div>
        {nav}
        <div className="mt-auto rounded-xl bg-secondary/60 p-4">
          <Leaf className="mb-3 size-5 text-primary" />
          <h2 className="text-sm">{t("tagline")}</h2>
          <p className="mt-2 text-xs">{t("dashboardFootnote")}</p>
        </div>
        <div className="mt-4">{signOutForm}</div>
      </aside>
      <div className="min-w-0">
        <header className="app-header">
          <div className="flex min-w-0 items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              aria-label={t("menu")}
              onClick={() => setMobile(true)}
            >
              <Menu />
            </Button>
            <div className="flex min-w-0 items-center text-xs text-muted-foreground">
              <span className="truncate">{t(role === "admin" ? "adminWorkspace" : "workspace")}</span>
              <ChevronRight className="mx-2 inline size-3 shrink-0 rtl:rotate-180" />
              <span className="truncate font-medium text-foreground">{t(current.labelKey)}</span>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <LanguageSelector />
          </div>
        </header>
        <main className="content-area">{children}</main>
      </div>
      <Sheet open={mobile} onOpenChange={setMobile}>
        <SheetContent side={locale === "ur" ? "right" : "left"} showCloseButton={false} className="gap-0">
          <SheetHeader>
            <SheetTitle>{t("navigation")}</SheetTitle>
          </SheetHeader>
          <div className="flex min-h-0 flex-1 flex-col px-4 pb-4">
            <Brand />
            <div className="my-6">{workspaceCard}</div>
            {nav}
            <div className="mt-auto pt-4">{signOutForm}</div>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
