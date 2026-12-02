import { redirect } from "next/navigation";
import { getAccountAccess } from "@/lib/supabase/access";
import { listConversations } from "@/lib/supabase/conversations";
import { OwnerSessions } from "./owner-sessions";

export const dynamic = "force-dynamic";

export default async function SessionsPage() {
  const access = await getAccountAccess();
  if (!access) redirect("/auth-check");
  if (access.role !== "owner") redirect("/entry");
  const conversations = await listConversations();
  return <OwnerSessions conversations={conversations} />;
}
