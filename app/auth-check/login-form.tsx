"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useFormik } from "formik";
import { useTranslations } from "next-intl";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/shared";
import { loginSchema } from "@/lib/validation";
import { signIn } from "./actions";

export function LoginForm() {
  const t = useTranslations();
  const router = useRouter();
  const [failed, setFailed] = useState(false);
  const form = useFormik({
    initialValues: { email: "", password: "" },
    validationSchema: loginSchema,
    onSubmit: async (values) => {
      setFailed(false);
      const data = new FormData();
      data.set("email", values.email.trim());
      data.set("password", values.password);
      const result = await signIn(data);
      if (!result.ok) {
        setFailed(true);
        return;
      }
      router.replace("/entry");
    },
  });
  const emailError = Boolean(form.touched.email && form.errors.email);
  const passwordError = Boolean(form.touched.password && form.errors.password);
  return (
    <form noValidate onSubmit={form.handleSubmit} className="grid gap-5">
      <div className="grid gap-1.5">
        <Field label={t("email")} name="email" type="email" autoComplete="username" value={form.values.email} onChange={form.handleChange} onBlur={form.handleBlur} aria-invalid={emailError} aria-describedby={emailError ? "auth-email-error" : undefined} />
        {emailError && (
          <p id="auth-email-error" role="alert" className="text-sm font-medium text-destructive">
            {t("invalidEmail")}
          </p>
        )}
      </div>
      <div className="grid gap-1.5">
        <Field label={t("password")} name="password" type="password" autoComplete="current-password" value={form.values.password} onChange={form.handleChange} onBlur={form.handleBlur} aria-invalid={passwordError} aria-describedby={passwordError ? "auth-password-error" : undefined} />
        {passwordError && (
          <p id="auth-password-error" role="alert" className="text-sm font-medium text-destructive">
            {t("requiredPassword")}
          </p>
        )}
      </div>
      <Button type="submit" className="min-h-12 w-full" disabled={form.isSubmitting} aria-busy={form.isSubmitting}>
        {form.isSubmitting ? t("signingIn") : t("signIn")}
        {!form.isSubmitting && <ArrowRight className="rtl:rotate-180" />}
      </Button>
      {failed && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {t("authFailed")}
        </p>
      )}
    </form>
  );
}
