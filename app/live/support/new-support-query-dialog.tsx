"use client";

import { useState } from "react";
import { useFormik } from "formik";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Plus } from "lucide-react";
import { Field } from "@/components/shared";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supportTicketSchema } from "@/lib/validation";
import { createSupportAction } from "../actions";

export function NewSupportQueryDialog({ onCreated }: { onCreated: (ticketId: string) => void }) {
  const t = useTranslations();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  const form = useFormik({
    initialValues: { subject: "", body: "" },
    validationSchema: supportTicketSchema,
    onSubmit: async (value, helpers) => {
      setFailed(false);
      const result = await createSupportAction(value);
      if (!result.ok) {
        setFailed(true);
        return;
      }
      helpers.resetForm();
      setOpen(false);
      onCreated(result.ticketId);
      router.refresh();
    },
  });
  const invalid = form.submitCount > 0 && !form.isValid;

  return (
    <>
      <Button
        type="button"
        onClick={() => {
          setFailed(false);
          setOpen(true);
        }}
      >
        <Plus />
        {t("newQuery")}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>{t("newQuery")}</DialogTitle>
            <DialogDescription>{t("newQueryHint")}</DialogDescription>
          </DialogHeader>
          <form className="grid gap-5" noValidate onSubmit={form.handleSubmit}>
            <Field
              label={t("subject")}
              name="subject"
              value={form.values.subject}
              onChange={form.handleChange}
              onBlur={form.handleBlur}
              required
              maxLength={200}
              autoComplete="off"
              aria-invalid={invalid || failed}
            />
            <div className="grid gap-2">
              <Label htmlFor="support-query-message">{t("message")}</Label>
              <Textarea
                id="support-query-message"
                name="body"
                value={form.values.body}
                onChange={form.handleChange}
                onBlur={form.handleBlur}
                required
                maxLength={3000}
                aria-invalid={invalid || failed}
              />
            </div>
            {invalid && <p role="alert" className="text-sm font-medium text-destructive">{t("supportInvalid")}</p>}
            {failed && <p role="alert" className="text-sm font-medium text-destructive">{t("saveFailed")}</p>}
            <div className="form-actions">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                {t("cancel")}
              </Button>
              <Button type="submit" disabled={form.isSubmitting} aria-busy={form.isSubmitting}>
                {t("submit")}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
