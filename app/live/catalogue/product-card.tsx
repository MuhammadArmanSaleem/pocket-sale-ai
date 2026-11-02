"use client";
import Image from "next/image";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Shirt } from "lucide-react";
import { Money } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { CatalogueProduct } from "@/lib/types";
import { AddVariantForm } from "../add-variant-form";
import { PhotoUpload } from "../photo-upload";
import { ProductDetailsEditor } from "../product-details-editor";
import { VariantEditor } from "../variant-editor";
import { VisibilityButton } from "../visibility-button";

export function ProductCard({ shopId, product }: { shopId: string; product: CatalogueProduct }) {
  const t = useTranslations();
  const [open, setOpen] = useState(false);
  const photo = product.photos[0];
  const price = product.product_variants.length ? Math.min(...product.product_variants.map((variant) => Number(variant.unit_price))) : 0;
  const units = product.product_variants.reduce((total, variant) => total + variant.stock_quantity, 0);
  return (
    <article className="surface overflow-hidden">
      <div className="relative aspect-[16/9] overflow-hidden bg-muted">
        {photo?.url ? (
          <Image unoptimized width={640} height={360} src={photo.url} alt={product.name} className="size-full object-cover" />
        ) : (
          <div className="flex size-full items-center justify-center text-muted-foreground">
            <Shirt className="size-16 stroke-1" />
          </div>
        )}
        <span className="absolute end-3 top-3 status-pill bg-card">{t(product.is_visible ? "active" : "hidden")}</span>
      </div>
      <div className="p-5">
        <div className="mb-1 text-xs text-muted-foreground">{product.category || "—"}</div>
        <h2>{product.name}</h2>
        <div className="mt-3 flex justify-between gap-2">
          <span className="font-semibold"><Money value={price} /></span>
          <span className="muted">{units} {t("units")}</span>
        </div>
        <div className="mt-3 flex flex-wrap gap-1">
          {product.product_variants.map((variant) => (
            <span key={variant.id} className="rounded bg-muted px-2 py-1 text-xs">
              <bdi>{variant.size} / {variant.colour}</bdi> · {variant.stock_quantity}
            </span>
          ))}
        </div>
        <div className="mt-5 flex gap-2 border-t pt-4">
          <Button type="button" variant="outline" className="flex-1" onClick={() => setOpen(true)}>{t("edit")}</Button>
          <VisibilityButton productId={product.id} visible={product.is_visible} />
        </div>
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>{product.name}</DialogTitle>
            <DialogDescription>{t("productHelp")}</DialogDescription>
          </DialogHeader>
          <ProductDetailsEditor startOpen productId={product.id} version={product.updated_at} name={product.name} category={product.category} description={product.description} />
          <section className="grid gap-3" aria-labelledby={`variants-${product.id}`}>
            <h3 id={`variants-${product.id}`}>{t("variants")}</h3>
            {product.product_variants.map((variant) => (
              <div key={variant.id} className="grid gap-2 rounded-lg border p-4">
                <p className="text-sm"><bdi>{variant.size} / {variant.colour}</bdi> · <Money value={Number(variant.unit_price)} /> · {t("stock")}: {variant.stock_quantity}</p>
                <VariantEditor variantCount={product.product_variants.length} variantId={variant.id} productId={product.id} version={variant.updated_at} size={variant.size} colour={variant.colour} price={Number(variant.unit_price)} stock={variant.stock_quantity} />
              </div>
            ))}
            <AddVariantForm productId={product.id} variantCount={product.product_variants.length} />
          </section>
          <section className="grid gap-3" aria-labelledby={`photos-${product.id}`}>
            <h3 id={`photos-${product.id}`}>{t("photos")}</h3>
            {product.photos.length > 0 && (
              <div className="flex flex-wrap gap-3">
                {product.photos.map((item) => item.url
                  ? <Image key={item.id} src={item.url} alt={product.name} width={120} height={120} unoptimized className="rounded-lg object-cover" />
                  : <p key={item.id} role="alert">{t("photoLoadFailed")}</p>)}
              </div>
            )}
            <PhotoUpload shopId={shopId} productId={product.id} photoCount={product.photos.length} />
          </section>
          <div className="form-actions">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>{t("close")}</Button>
          </div>
        </DialogContent>
      </Dialog>
    </article>
  );
}
