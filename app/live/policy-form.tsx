"use client";
import { useState } from "react";
import { useFormik } from "formik";
import { useTranslations } from "next-intl";
import { Field } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { shopPolicySchema } from "@/lib/validation";
import { cn } from "@/lib/utils";
import type { ShopPolicyInput } from "@/lib/types";
import { savePolicyAction } from "./actions";

export function PolicyForm({ initial, fullWidth = false }: { initial: ShopPolicyInput; fullWidth?: boolean }) {
  const t = useTranslations();
  const [status, setStatus] = useState<"error" | "success" | null>(null);
  const form = useFormik({ initialValues: initial, validationSchema: shopPolicySchema, onSubmit: async (values) => {
    setStatus(null);
    const result = await savePolicyAction(values);
    setStatus(result.ok ? "success" : "error");
  }});
  return <form className={cn("surface grid gap-4 p-6", !fullWidth && "max-w-2xl")} noValidate onSubmit={form.handleSubmit}>
    <h2>{t("policies")}</h2>
    <Field label={t("deliveryTime")} name="deliveryTime" value={form.values.deliveryTime} onChange={form.handleChange} onBlur={form.handleBlur} />
    <Field label={t("deliveryCharges")} name="deliveryCharge" type="number" min="0" step="0.01" value={form.values.deliveryCharge} onChange={form.handleChange} onBlur={form.handleBlur} />
    <div className="grid gap-2">
      <Label htmlFor="returns-policy">{t("returns")}</Label>
      <Textarea id="returns-policy" name="returnsPolicy" value={form.values.returnsPolicy} onChange={form.handleChange} onBlur={form.handleBlur} />
    </div>
    {form.submitCount > 0 && !form.isValid && <p role="alert">{t("invalid")}</p>}
    {status === "success" && <p role="status">{t("saved")}</p>}
    {status === "error" && <p role="alert">{t("saveFailed")}</p>}
    <Button disabled={form.isSubmitting} type="submit">{t("save")}</Button>
  </form>;
}
