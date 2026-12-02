import { redirect } from "next/navigation";
import { getAccountAccess } from "@/lib/supabase/access";
import { listSupportTickets } from "@/lib/supabase/support";
import { OwnerSupport } from "./owner-support";

export const dynamic = "force-dynamic";

export default async function OwnerSupportPage() {
  const access = await getAccountAccess();
  if (!access) redirect("/auth-check");
  if (access.role !== "owner") redirect("/entry");
  const tickets = await listSupportTickets();
  return <OwnerSupport tickets={tickets} />;
}
