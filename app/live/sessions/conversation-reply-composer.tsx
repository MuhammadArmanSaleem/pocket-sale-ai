"use client";

import { useState } from "react";
import { useFormik } from "formik";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MAX_CONVERSATION_MESSAGE_LENGTH } from "@/lib/constants";
import { conversationReplySchema } from "@/lib/validation";
import { replyConversationAction } from "../actions";

export function ConversationReplyComposer({ conversationId }: { conversationId: string }) {
  const t = useTranslations();
  const router = useRouter();
  const [status, setStatus] = useState<"success" | "error" | null>(null);
  const form = useFormik({
    initialValues: { conversationId, body: "" },
    validationSchema: conversationReplySchema,
    onSubmit: async (value, helpers) => {
      setStatus(null);
      const result = await replyConversationAction({ conversationId, body: value.body });
      if (!result.ok) {
        setStatus("error");
        return;
      }
      helpers.resetForm({ values: { conversationId, body: "" } });
      setStatus("success");
      router.refresh();
    },
  });
  const invalid = form.submitCount > 0 && !form.isValid;

  return (
    <form onSubmit={form.handleSubmit} noValidate className="grid gap-2 border-t pt-4">
      <div className="flex items-center gap-2">
        <Input
          name="body"
          value={form.values.body}
          onChange={(event) => {
            setStatus(null);
            form.handleChange(event);
          }}
          onBlur={form.handleBlur}
          placeholder={t("replyPlaceholder")}
          aria-label={t("message")}
          aria-invalid={invalid || status === "error"}
          autoComplete="off"
          maxLength={MAX_CONVERSATION_MESSAGE_LENGTH}
          className="min-w-0 flex-1"
        />
        <Button
          type="submit"
          size="icon"
          className="rounded-full"
          aria-label={t("send")}
          disabled={form.isSubmitting}
          aria-busy={form.isSubmitting}
        >
          <Send className="rtl:-scale-x-100" />
        </Button>
      </div>
      {invalid && <p role="alert" className="text-sm font-medium text-destructive">{t("conversationInvalid")}</p>}
      {status === "error" && <p role="alert" className="text-sm font-medium text-destructive">{t("saveFailed")}</p>}
      {status === "success" && <p role="status" className="text-sm text-muted-foreground">{t("conversationReplySent")}</p>}
    </form>
  );
}
