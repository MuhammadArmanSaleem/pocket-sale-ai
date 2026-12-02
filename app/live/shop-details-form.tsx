"use client";

import { useState } from "react";
import { useFormik } from "formik";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Field } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { shopDetailsSchema } from "@/lib/validation";
import { PAKISTAN_PHONE_EXAMPLE } from "@/lib/phone";
import type { ShopDetails } from "@/lib/types";
import { saveShopDetailsAction } from "./actions";

export function ShopDetailsForm({ initial }: { initial: ShopDetails }) {
  const t = useTranslations();
  const router = useRouter();
  const [status, setStatus] = useState<"error" | "success" | null>(null);
  const form = useFormik({
    initialValues: initial,
    validationSchema: shopDetailsSchema,
    onSubmit: async (values) => {
      setStatus(null);
      const result = await saveShopDetailsAction(values);
      setStatus(result.ok ? "success" : "error");
      if (result.ok) router.refresh();
    },
  });
  return (
    <form className="surface grid gap-4 p-6" noValidate onSubmit={form.handleSubmit}>
      <div>
        <h2>{t("shopDetails")}</h2>
        <p className="mt-1 text-xs">{t("shopDetailsHint")}</p>
      </div>
      <Field
        label={t("shopName")}
        name="name"
        autoComplete="organization"
        maxLength={160}
        value={form.values.name}
        onChange={form.handleChange}
        onBlur={form.handleBlur}
        aria-invalid={!!(form.touched.name && form.errors.name)}
        aria-describedby={form.touched.name && form.errors.name ? "shop-name-error" : undefined}
      />
      {form.touched.name && form.errors.name && (
        <p id="shop-name-error" role="alert">{t("ownerShopError")}</p>
      )}
      <Field
        label={t("phone")}
        name="phone"
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        dir="ltr"
        maxLength={20}
        placeholder={PAKISTAN_PHONE_EXAMPLE}
        value={form.values.phone}
        onChange={form.handleChange}
        onBlur={form.handleBlur}
        aria-invalid={!!(form.touched.phone && form.errors.phone)}
        aria-describedby={form.touched.phone && form.errors.phone ? "shop-phone-error shop-phone-hint" : "shop-phone-hint"}
      />
      {form.touched.phone && form.errors.phone && (
        <p id="shop-phone-error" role="alert">{t("phoneInvalid")}</p>
      )}
      <p id="shop-phone-hint" className="text-xs">{t("phoneHint")}</p>
      {form.submitCount > 0 && !form.isValid && <p role="alert">{t("invalid")}</p>}
      {status === "success" && <p role="status">{t("saved")}</p>}
      {status === "error" && <p role="alert">{t("saveFailed")}</p>}
      <Button disabled={form.isSubmitting} type="submit">{t("save")}</Button>
    </form>
  );
}
