import "server-only";

// Local design-review shortcut. Never enable this on a shared or production
// deployment: it mints a real owner session without a password.
export function devOwnerLoginEnabled(): boolean {
  return process.env.NODE_ENV === "development"
    && process.env.ENABLE_DEV_OWNER_LOGIN === "true"
    && Boolean(process.env.DEV_OWNER_EMAIL?.trim())
    && Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL)
    && Boolean(process.env.SUPABASE_SECRET_KEY);
}
