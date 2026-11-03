"use client";

import { useState, type ChangeEvent } from "react";
import { useFormik } from "formik";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Plus, Trash2 } from "lucide-react";
import { Choice, Field, Money } from "@/components/shared";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  MAX_ORDER_CUSTOMER_NAME,
  MAX_ORDER_DELIVERY_CHARGE,
  MAX_ORDER_ITEM_QUANTITY,
  MAX_ORDER_ITEMS,
} from "@/lib/constants";
import type {
  ConversationOption,
  OrderCreateInput,
  OrderStockVariant,
} from "@/lib/types";
import { orderCreateSchema } from "@/lib/validation";
import { createOrderAction } from "../actions";

interface OrderItemValues {
  variantId: string;
  quantity: string;
}

interface OrderFormValues {
  customerName: string;
  customerPhone: string;
  deliveryCharge: string;
  conversationId: string;
  items: OrderItemValues[];
}

const NO_CONVERSATION = "none";

function initialValues(defaultDeliveryCharge: number): OrderFormValues {
  return {
    customerName: "",
    customerPhone: "",
    deliveryCharge: String(defaultDeliveryCharge),
    conversationId: NO_CONVERSATION,
    items: [{ variantId: "", quantity: "1" }],
  };
}

function toOrderInput(values: OrderFormValues): OrderCreateInput {
  return {
    customerName: values.customerName,
    customerPhone: values.customerPhone,
    deliveryCharge:
      values.deliveryCharge.trim() === "" ? Number.NaN : Number(values.deliveryCharge),
    conversationId:
      values.conversationId === NO_CONVERSATION ? null : values.conversationId,
    items: values.items.map((item) => ({
      variantId: item.variantId,
      quantity: item.quantity.trim() === "" ? Number.NaN : Number(item.quantity),
    })),
  };
}

export function NewOrderDialog({
  variants,
  conversations,
  defaultDeliveryCharge,
  onCreated,
}: {
  variants: readonly OrderStockVariant[];
  conversations: readonly ConversationOption[];
  defaultDeliveryCharge: number;
  onCreated: (orderId: string) => void;
}) {
  const t = useTranslations();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [invalid, setInvalid] = useState(false);
  const [failed, setFailed] = useState(false);
  const form = useFormik<OrderFormValues>({
    initialValues: initialValues(defaultDeliveryCharge),
    onSubmit: async (values, helpers) => {
      setInvalid(false);
      setFailed(false);
      const input = toOrderInput(values);
      try {
        await orderCreateSchema.validate(input, { abortEarly: false });
      } catch {
        setInvalid(true);
        return;
      }
      const result = await createOrderAction(input);
      if (!result.ok) {
        setFailed(true);
        return;
      }
      helpers.resetForm({ values: initialValues(defaultDeliveryCharge) });
      setOpen(false);
      onCreated(result.orderId);
      router.refresh();
    },
  });

  const variantById = new Map(variants.map((variant) => [variant.variantId, variant]));
  const subtotal = form.values.items.reduce((sum, item) => {
    const variant = variantById.get(item.variantId);
    const quantity = Number(item.quantity);
    if (!variant || !Number.isFinite(quantity)) return sum;
    return sum + variant.price * quantity;
  }, 0);
  const delivery = Number(form.values.deliveryCharge);
  const total = subtotal + (Number.isFinite(delivery) ? delivery : 0);
  const conversationOptions = [
    { value: NO_CONVERSATION, label: t("orderNoConversation") },
    ...conversations.map((conversation) => ({
      value: conversation.id,
      label: `${conversation.customerName || conversation.customerPhone} · ${conversation.customerPhone}`,
    })),
  ];

  function setItem(index: number, patch: Partial<OrderItemValues>) {
    setInvalid(false);
    setFailed(false);
    const next = form.values.items.map((item, itemIndex) =>
      itemIndex === index ? { ...item, ...patch } : item,
    );
    form.setFieldValue("items", next);
  }

  function handleFieldChange(event: ChangeEvent<HTMLInputElement>) {
    setInvalid(false);
    setFailed(false);
    form.handleChange(event);
  }

  function addItem() {
    if (form.values.items.length >= MAX_ORDER_ITEMS) return;
    setInvalid(false);
    setFailed(false);
    form.setFieldValue("items", [...form.values.items, { variantId: "", quantity: "1" }]);
  }

  function removeItem(index: number) {
    if (form.values.items.length <= 1) return;
    setInvalid(false);
    setFailed(false);
    form.setFieldValue(
      "items",
      form.values.items.filter((_, itemIndex) => itemIndex !== index),
    );
  }

  return (
    <>
      <Button
        type="button"
        onClick={() => {
          setInvalid(false);
          setFailed(false);
          setOpen(true);
        }}
        disabled={variants.length === 0}
      >
        <Plus />
        {t("newOrder")}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent showCloseButton={false} className="max-h-[calc(100%-2rem)] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{t("newOrder")}</DialogTitle>
            <DialogDescription>{t("newOrderHint")}</DialogDescription>
          </DialogHeader>
          <form className="grid gap-5" noValidate onSubmit={form.handleSubmit}>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field
                label={t("customerName")}
                name="customerName"
                value={form.values.customerName}
                onChange={handleFieldChange}
                onBlur={form.handleBlur}
                required
                maxLength={MAX_ORDER_CUSTOMER_NAME}
                autoComplete="off"
                aria-invalid={invalid || failed}
              />
              <Field
                label={t("customerPhone")}
                name="customerPhone"
                type="tel"
                inputMode="tel"
                value={form.values.customerPhone}
                onChange={handleFieldChange}
                onBlur={form.handleBlur}
                required
                maxLength={40}
                placeholder="+92 300 1234567"
                autoComplete="off"
                aria-invalid={invalid || failed}
              />
              <Field
                label={t("deliveryCharge")}
                name="deliveryCharge"
                type="number"
                inputMode="decimal"
                min={0}
                max={MAX_ORDER_DELIVERY_CHARGE}
                step="0.01"
                value={form.values.deliveryCharge}
                onChange={handleFieldChange}
                onBlur={form.handleBlur}
                aria-invalid={invalid || failed}
              />
              <div className="grid gap-2">
                <Label>{t("orderConversation")}</Label>
                <Choice
                  label={t("orderConversation")}
                  value={form.values.conversationId}
                  onChange={(value) => { setInvalid(false); setFailed(false); form.setFieldValue("conversationId", value); }}
                  options={conversationOptions}
                />
              </div>
            </div>

            <section className="grid gap-3" aria-labelledby="new-order-items-title">
              <div className="flex items-center justify-between gap-3">
                <h3 id="new-order-items-title" className="text-sm font-semibold">
                  {t("orderItems")}
                </h3>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={addItem}
                  disabled={form.values.items.length >= MAX_ORDER_ITEMS}
                >
                  <Plus />
                  {t("addItem")}
                </Button>
              </div>
              {form.values.items.map((item, index) => {
                const variant = variantById.get(item.variantId);
                const quantity = Number(item.quantity);
                const overStock =
                  variant !== undefined && Number.isFinite(quantity) && quantity > variant.stock;
                return (
                  <div key={index} className="grid gap-3 rounded-lg border p-3 sm:grid-cols-[minmax(0,1fr)_6rem_auto]">
                    <div className="grid gap-2">
                      <Label htmlFor={`order-item-${index}`}>{t("product")}</Label>
                      <Select
                        value={item.variantId || undefined}
                        onValueChange={(value) => setItem(index, { variantId: value })}
                      >
                        <SelectTrigger
                          id={`order-item-${index}`}
                          aria-invalid={invalid || failed}
                          className="w-full"
                        >
                          <SelectValue placeholder={t("chooseOrderProduct")} />
                        </SelectTrigger>
                        <SelectContent>
                          {variants.map((option) => (
                            <SelectItem key={option.variantId} value={option.variantId}>
                              {`${option.productName} · ${option.size} / ${option.colour} · Rs ${option.price} · ${t("stockLeft", { count: option.stock })}`}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor={`order-quantity-${index}`}>{t("quantity")}</Label>
                      <Input
                        id={`order-quantity-${index}`}
                        name={`items[${index}].quantity`}
                        type="number"
                        inputMode="numeric"
                        min={1}
                        max={MAX_ORDER_ITEM_QUANTITY}
                        step="1"
                        value={item.quantity}
                        onChange={handleFieldChange}
                        onBlur={form.handleBlur}
                        aria-invalid={invalid || failed || overStock}
                      />
                    </div>
                    <div className="flex items-end">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={t("remove")}
                        onClick={() => removeItem(index)}
                        disabled={form.values.items.length <= 1}
                      >
                        <Trash2 />
                      </Button>
                    </div>
                    {overStock && variant && (
                      <p className="text-xs font-medium text-warning sm:col-span-3">
                        {t("orderOverStock", { count: variant.stock })}
                      </p>
                    )}
                  </div>
                );
              })}
            </section>

            <dl className="ms-auto grid w-full max-w-64 gap-2 border-t pt-4 text-sm">
              <div className="flex items-center justify-between gap-4">
                <dt className="text-muted-foreground">{t("subtotal")}</dt>
                <dd>
                  <Money value={subtotal} />
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-muted-foreground">{t("deliveryCharge")}</dt>
                <dd>
                  <Money value={Number.isFinite(delivery) ? delivery : 0} />
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4 border-t pt-2 font-semibold">
                <dt>{t("total")}</dt>
                <dd>
                  <Money value={total} />
                </dd>
              </div>
            </dl>

            {invalid && <p role="alert" className="text-sm font-medium text-destructive">{t("orderInvalid")}</p>}
            {failed && <p role="alert" className="text-sm font-medium text-destructive">{t("orderCreateFailed")}</p>}
            <div className="form-actions">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                {t("cancel")}
              </Button>
              <Button type="submit" disabled={form.isSubmitting} aria-busy={form.isSubmitting}>
                {t("createOrder")}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
