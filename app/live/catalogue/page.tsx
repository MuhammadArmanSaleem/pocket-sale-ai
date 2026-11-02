import Link from "next/link";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Search } from "lucide-react";
import { cataloguePageHref, parseCataloguePage, parseCatalogueSearch, parseCatalogueStatus } from "@/lib/pagination";
import { MAX_CATALOGUE_SEARCH_LENGTH } from "@/lib/constants";
import { Empty, Heading } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { productFilters } from "@/lib/data";
import { getAccountAccess } from "@/lib/supabase/access";
import { listProducts } from "@/lib/supabase/catalogue";
import { loadShopPolicy } from "@/lib/supabase/policies";
import { PolicyForm } from "../policy-form";
import { CatalogueActions } from "./catalogue-actions";
import { ProductCard } from "./product-card";

export const dynamic = "force-dynamic";

export default async function CataloguePage({ searchParams }: { searchParams: Promise<{ page?: string | string[]; q?: string | string[]; status?: string | string[]; add?: string | string[] }> }) {
  const params = await searchParams;
  const page = parseCataloguePage(params.page);
  const search = parseCatalogueSearch(params.q);
  const status = parseCatalogueStatus(params.status);
  const add = Array.isArray(params.add) ? params.add[0] : params.add;
  const openAdd = add === "1";
  const t = await getTranslations();
  const access = await getAccountAccess();
  if (!access) redirect("/auth-check");
  if (access.role !== "owner") redirect("/entry");
  const [products, policy] = await Promise.all([listProducts(page, search, status), loadShopPolicy()]);
  return (
    <>
      <Heading title={t("catalogueTitle")} subtitle={t("catalogueSub")} action={<CatalogueActions openOnLoad={openAdd} closeHref={cataloguePageHref(page, search, status)} />} />
      <Tabs defaultValue="products">
        <TabsList className="mb-6">
          <TabsTrigger value="products">{t("products")}</TabsTrigger>
          <TabsTrigger value="policies">{t("policies")}</TabsTrigger>
        </TabsList>
        <TabsContent value="products">
          <div id="products" className="mb-5 flex flex-wrap justify-between gap-4">
            <form action="/live/catalogue" method="get" className="flex min-w-48 flex-1 gap-2 md:max-w-md">
              {status !== "all" && <input type="hidden" name="status" value={status} />}
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input id="catalogue-search" name="q" defaultValue={search} maxLength={MAX_CATALOGUE_SEARCH_LENGTH} aria-label={t("searchProductNames")} placeholder={t("search")} className="ps-10" />
              </div>
              <Button type="submit" variant="outline">{t("searchAction")}</Button>
              {search && <Button asChild variant="ghost"><Link href={cataloguePageHref(1, "", status)}>{t("clearSearch")}</Link></Button>}
            </form>
            <div className="flex flex-wrap gap-1">
              {productFilters.map((filter) => (
                <Button key={filter} asChild variant={status === filter ? "secondary" : "ghost"}>
                  <Link href={cataloguePageHref(1, search, filter)}>{t(filter)}</Link>
                </Button>
              ))}
            </div>
          </div>
          {products.photoError && <p role="alert" className="mb-4">{t("photoLoadFailed")}</p>}
          {products.items.length === 0 ? <Empty /> : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {products.items.map((product) => <ProductCard key={product.id} shopId={access.shopId} product={product} />)}
            </div>
          )}
          <nav aria-label={t("cataloguePagination")} className="flex flex-wrap items-center gap-3 py-6">
            {page > 1 && <Button asChild variant="outline"><Link href={cataloguePageHref(page - 1, search, status)}>{t("previousPage")}</Link></Button>}
            <span>{t("pageNumber", { number: page })}</span>
            {products.hasNext && <Button asChild variant="outline"><Link href={cataloguePageHref(page + 1, search, status)}>{t("nextPage")}</Link></Button>}
          </nav>
        </TabsContent>
        <TabsContent value="policies">
          {policy ? <PolicyForm initial={policy} /> : <p className="surface p-6 text-sm">{t("policyMissing")}</p>}
        </TabsContent>
      </Tabs>
    </>
  );
}
