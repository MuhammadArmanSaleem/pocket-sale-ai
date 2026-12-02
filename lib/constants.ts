import type { Direction, Locale } from "./types";
export const LOCALE_COOKIE = "pocketsales-locale";
export const DEFAULT_LOCALE: Locale = "en";
export const LOCALE_DIRECTION: Record<Locale, Direction> = {
  en: "ltr",
  ur: "rtl",
};
export const COOKIE_MAX_AGE = 31536000;
export const SHOP_ID = "studio";
export const MAX_IMPORT_BYTES = 2 * 1024 * 1024;
export const MAX_IMPORT_ROWS = 500;
export const MAX_LIVE_IMPORT_PRODUCTS = 25;
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
export const MAX_PHOTOS = 6;
export const PRODUCT_IMAGE_BUCKET = "product-images";
export const PRODUCT_IMAGE_URL_SECONDS = 300;
export const IMPORT_HEADERS = [
  "name",
  "category",
  "size",
  "colour",
  "price",
  "stock",
] as const;
export const isLocale = (value: unknown): value is Locale =>
  value === "en" || value === "ur";

export const PHOTO_MIME_TYPES = ["image/png", "image/jpeg", "image/webp"];

// Provisional application password bounds; hosted Auth settings also apply.
export const MIN_NEW_PASSWORD_LENGTH = 12;
export const MAX_PASSWORD_BYTES = 72;

export const MAX_PRODUCT_VARIANTS = 100;

export const CATALOGUE_PAGE_SIZE = 20;
export const MAX_CATALOGUE_PAGE = 10000;
export const MAX_CATALOGUE_SEARCH_LENGTH = 100;
// Provisional attention threshold for the dashboard; not a stock policy.
export const LOW_STOCK_THRESHOLD = 5;

export const MAX_CONVERSATION_MESSAGE_LENGTH = 4000;
export const MAX_CONVERSATION_CUSTOMER_NAME = 200;
export const MAX_EXTERNAL_MESSAGE_ID = 200;
export const CONVERSATION_PAGE_SIZE = 50;
export const CONVERSATION_ACTIVITY_DAYS = 7;

export const MAX_ORDER_ITEMS = 50;
export const MAX_ORDER_ITEM_QUANTITY = 99;
export const MAX_ORDER_CUSTOMER_NAME = 200;
export const MAX_ORDER_DELIVERY_CHARGE = 999999;
export const ORDER_PAGE_SIZE = 50;
