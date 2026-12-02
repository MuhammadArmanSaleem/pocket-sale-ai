import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { MessagesSquare, Package, Store } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { devOwnerLoginEnabled } from "@/lib/dev-owner-login";
import { Brand } from "@/components/brand";
import { LanguageSelector } from "@/components/language-selector";
import { Badge } from "@/components/ui/badge";
import { LoginForm } from "./login-form";
import { DevOwnerLogin } from "./dev-owner-login";

export const dynamic = "force-dynamic";

export default async function AuthCheck() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const signedIn = !error && Boolean(data?.claims?.sub);
  if (signedIn) redirect("/entry");
  const devLoginEnabled = devOwnerLoginEnabled();
  const t = await getTranslations();
  return (
    <div className="min-h-dvh">
      <header className="app-header">
        <Brand />
        <LanguageSelector />
      </header>
      <main className="mx-auto grid max-w-6xl gap-12 px-6 py-10 md:grid-cols-2 md:items-center md:py-20">
        <div>
          <Badge variant="secondary" className="mb-6">
            {t("secureAccess")}
          </Badge>
          <h1 className="text-4xl leading-tight md:text-5xl">{t("tagline")}</h1>
          <p className="mt-5 max-w-md text-base">{t("loginSub")}</p>
          <div className="mt-10 flex gap-3" aria-hidden="true">
            <span className="icon-tile">
              <Store />
            </span>
            <span className="icon-tile">
              <MessagesSquare />
            </span>
            <span className="icon-tile">
              <Package />
            </span>
          </div>
        </div>
        <section className="surface p-6 md:p-9" aria-labelledby="sign-in-title">
          <div className="icon-tile mb-5">
            <Store />
          </div>
          <h2 id="sign-in-title" className="text-2xl">
            {t("loginTitle")}
          </h2>
          <p className="my-4 text-sm">{t("signInHint")}</p>
          <LoginForm />
          {devLoginEnabled && <DevOwnerLogin />}
        </section>
      </main>
    </div>
  );
}
