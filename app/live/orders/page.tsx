import { redirect } from "next/navigation";
import { listConversationOptions } from "@/lib/supabase/conversations";
import { listOrders, listOrderVariants } from "@/lib/supabase/orders";
import { loadShopPolicy } from "@/lib/supabase/policies";
import { getAccountAccess } from "@/lib/supabase/access";
import { OwnerOrders } from "./owner-orders";

export const dynamic = "force-dynamic";

export default async function OrdersPage() {
  const access = await getAccountAccess();
  if (!access) redirect("/auth-check");
  if (access.role !== "owner") redirect("/entry");
  const [orders, variants, conversations, policy] = await Promise.all([
    listOrders(),
    listOrderVariants(),
    listConversationOptions(),
    loadShopPolicy(),
  ]);
  return (
    <OwnerOrders
      orders={orders}
      variants={variants}
      conversations={conversations}
      defaultDeliveryCharge={policy?.deliveryCharge ?? 0}
    />
  );
}
