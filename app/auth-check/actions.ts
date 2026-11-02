"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient as createServiceClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { devOwnerLoginEnabled } from "@/lib/dev-owner-login";
import { loginSchema } from "@/lib/validation";
import type { SignInResult } from "@/lib/types";

// Return a result instead of redirecting here: Formik's submit handler treats a
// thrown NEXT_REDIRECT as an unhandled error and logs a misleading warning.
export async function signIn(formData: FormData): Promise<SignInResult> {
  const email = formData.get("email");
  const password = formData.get("password");
  if (typeof email !== "string" || typeof password !== "string") return { ok: false };
  const valid = await loginSchema.isValid({ email, password }, { strict: true });
  if (!valid) return { ok: false };
  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) return { ok: false };
    revalidatePath("/auth-check");
    revalidatePath("/entry");
    return { ok: true };
  } catch {
    return { ok: false };
  }
}

export async function signOut() {
  const supabase = await createClient();
  const { error } = await supabase.auth.signOut();
  if (error) throw new Error("Unable to sign out");
  revalidatePath("/auth-check");
  redirect("/auth-check");
}

// Development-only shortcut for reviewing the owner dashboard. It uses a real
// Supabase session so RLS, shop scoping and actions remain realistic.
export async function devOwnerSignIn(): Promise<SignInResult> {
  if (!devOwnerLoginEnabled()) return { ok: false };
  const email = process.env.DEV_OWNER_EMAIL?.trim();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!email || !url || !secret) return { ok: false };
  try {
    const service = createServiceClient(url, secret, { auth: { autoRefreshToken: false, persistSession: false } });
    const { data, error } = await service.auth.admin.generateLink({ type: "magiclink", email });
    const tokenHash = data?.properties?.hashed_token;
    if (error || !tokenHash) return { ok: false };
    const supabase = await createClient();
    const { error: verifyError } = await supabase.auth.verifyOtp({ type: "magiclink", token_hash: tokenHash });
    if (verifyError) return { ok: false };
    revalidatePath("/auth-check");
    revalidatePath("/entry");
    return { ok: true };
  } catch {
    return { ok: false };
  }
}
