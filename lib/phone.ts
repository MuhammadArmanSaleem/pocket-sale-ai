// Pakistani numbers only. Users may type local or international form with
// spaces, dashes, dots or brackets; storage keeps one canonical +92 value.
const LOCAL_MOBILE = /^03\d{9}$/;
const BARE_MOBILE = /^3\d{9}$/;
const INTERNATIONAL_MOBILE = /^\+923\d{9}$/;
const LOCAL_LANDLINE = /^0(?!3)[2-9]\d{8,9}$/;
const INTERNATIONAL_LANDLINE = /^\+92(?!3)[2-9]\d{8,9}$/;

export const PAKISTAN_PHONE_EXAMPLE = "+92 300 1234567";

export function normalizePakistanPhone(value: unknown): string | null {
  if (typeof value !== "string") return null;
  let cleaned = value.trim().replace(/[\s\-.()]/g, "");
  if (!cleaned) return null;
  if (cleaned.startsWith("0092")) cleaned = `+92${cleaned.slice(4)}`;
  else if (/^92\d/.test(cleaned)) cleaned = `+${cleaned}`;
  if (LOCAL_MOBILE.test(cleaned)) return `+92${cleaned.slice(1)}`;
  if (BARE_MOBILE.test(cleaned)) return `+92${cleaned}`;
  if (LOCAL_LANDLINE.test(cleaned)) return `+92${cleaned.slice(1)}`;
  if (INTERNATIONAL_MOBILE.test(cleaned) || INTERNATIONAL_LANDLINE.test(cleaned)) return cleaned;
  return null;
}

export function isPakistanPhone(value: unknown): boolean {
  return normalizePakistanPhone(value) !== null;
}
