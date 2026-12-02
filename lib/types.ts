export type Locale = "en" | "ur";
export type Direction = "ltr" | "rtl";
export type Role = "owner" | "admin";
export type Page =
  | "overview"
  | "catalogue"
  | "sessions"
  | "orders"
  | "followups"
  | "support"
  | "owners"
  | "settings";
export type Stage = "login" | "setup" | "connection" | "workspace";
export interface Variant {
  id: string;
  size: string;
  colour: string;
  price: number;
  stock: number;
}
export interface VariantDraft extends Omit<Variant, "price" | "stock"> {
  price: string;
  stock: string;
}
export interface ProductPhoto {
  id: string;
  src: string;
}
export interface Product {
  id: string;
  name: string;
  category: string;
  description: string;
  visible: boolean;
  variants: Variant[];
  photos: ProductPhoto[];
}
export interface Shop {
  id: string;
  name: string;
  owner: string;
  email: string;
  connected: boolean;
}
export interface SupportMessage {
  id: string;
  sender: Role;
  text: string;
}
export interface Ticket {
  id: string;
  shopId: string;
  subject: string;
  status: TicketStatus;
  messages: SupportMessage[];
}
export interface Session {
  id: string;
  name: string;
  initials: string;
  intent: "product" | "delivery" | "order";
  mode: "ai" | "seller";
  messages: {
    id: string;
    text: string;
    sender: "customer" | "ai" | "seller";
  }[];
}
export interface NavigationItem {
  page: Page;
  icon:
    | "overview"
    | "catalogue"
    | "sessions"
    | "orders"
    | "followups"
    | "support"
    | "owners"
    | "settings";
}

export type DashboardNavigationIcon =
  | "overview"
  | "catalogue"
  | "sessions"
  | "orders"
  | "followups"
  | "support"
  | "settings"
  | "owners";

export interface DashboardNavigationItem {
  href: string;
  labelKey: DashboardNavigationIcon;
  icon: DashboardNavigationIcon;
  disabled?: boolean;
}
export interface CatalogueProps {
  policies: ShopPolicies;
  setPolicies: (policies: ShopPolicies) => void;
  products: Product[];
  onChange: (p: Product[]) => void;
  notify: (s: string) => void;
}
export interface ProductEditorProps {
  onDirty: () => void;
  product: Product | null;
  onCancel: () => void;
  onSave: (p: Product) => void;
}
export interface ImportDialogProps {
  open: boolean;
  setOpen: (v: boolean) => void;
  onImport: (v: Product[]) => void;
  hint?: string;
}
export interface SupportProps {
  shopFilter: string | null;
  clearShopFilter: () => void;
  role: Role;
  shops: Shop[];
  tickets: Ticket[];
  setTickets: (v: Ticket[]) => void;
  notify: (s: string) => void;
}
export interface SessionsProps {
  sessions: Session[];
  setSessions: (v: Session[]) => void;
  notify: (s: string) => void;
}
export interface NavigationProps {
  items: NavigationItem[];
  current: Page;
  go: (v: Page) => void;
}
export interface AttentionProps {
  icon: import("react").ReactNode;
  title: string;
  sub: string;
  onClick: () => void;
}
export interface HeadingProps {
  title: string;
  subtitle: string;
  action?: import("react").ReactNode;
}
export interface ChoiceProps {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: readonly { value: string; label: string }[];
}
export interface MoneyProps {
  value: number;
}
export type FieldProps = import("react").ComponentProps<
  typeof import("@/components/ui/input").Input
> & { label: string };
export interface RootLayoutProps {
  children: import("react").ReactNode;
}

export interface ShopPolicies {
  deliveryTime: string;
  deliveryCharges: number;
  returns: string;
}

export interface DuplicateVariant {
  first: number;
  second: number;
  size: string;
  colour: string;
}

export type AccountAccess =
  | { role: "admin" }
  | { role: "owner"; shopId: string }
  | { role: "suspended" }
  | { role: "unprovisioned" };

// Returned by the sign-in server action so the client can navigate itself.
// Throwing redirect() through Formik logs a false "unhandled error" warning.
export type SignInResult = { ok: true } | { ok: false };

export interface OwnerProductSummary {
  id: string;
  name: string;
  category: string;
  visible: boolean;
  updatedAt: string;
  variantCount: number;
  lowStockCount: number;
}

export interface OwnerOverview {
  products: { total: number; visible: number; hidden: number };
  variants: { total: number; lowStock: number };
  support: { open: number; waiting: number };
  conversations: {
    total: number;
    open: number;
    activity: ConversationActivityPoint[];
    recent: ConversationSummary[];
  };
  lowStockLimit: number;
  recentProducts: OwnerProductSummary[];
}

export type TicketStatus = "open" | "waiting" | "resolved";

export type ConversationStatus = "open" | "closed";
export type ConversationHandling = "ai" | "seller";
export type ConversationIntent = "product" | "delivery" | "order" | "other";
export type ConversationSender = "customer" | "ai" | "seller" | "system";

export interface ConversationMessageSummary {
  id: string;
  body: string;
  sender: ConversationSender;
  createdAt: string;
}

export interface ConversationSummary {
  id: string;
  customerName: string;
  customerPhone: string;
  status: ConversationStatus;
  handling: ConversationHandling;
  intent: ConversationIntent;
  lastMessageAt: string;
  createdAt: string;
  messages: ConversationMessageSummary[];
}

export interface ConversationActivityPoint {
  day: string;
  count: number;
}

export interface ConversationReplyInput {
  conversationId: string;
  body: string;
}

export interface ConversationHandlingInput {
  conversationId: string;
  handling: ConversationHandling;
}

export interface ConversationIngestInput {
  shopId: string;
  customerPhone: string;
  customerName: string;
  message: string;
  intent: ConversationIntent;
  externalMessageId: string | null;
}

export interface ConversationOption {
  id: string;
  customerName: string;
  customerPhone: string;
}

export interface SupportMessageSummary {
  id: string;
  body: string;
  authorRole: Role;
  createdAt: string;
}

export interface SupportTicketSummary {
  id: string;
  ticketNumber: number;
  shopId: string | null;
  subject: string;
  status: TicketStatus;
  messages: SupportMessageSummary[];
}

export interface AdminSupportTicketView extends SupportTicketSummary {
  shopName: string;
}

export interface AdminShopSummary {
  id: string;
  name: string;
  ownerName: string;
  phone: string;
  active: boolean;
}

export interface AdminShopDirectoryEntry extends AdminShopSummary {
  queryCount: number;
}

export interface AdminTicketSummary {
  id: string;
  subject: string;
  status: TicketStatus;
  shopId: string;
  shopName: string;
  createdAt: string;
}

export interface AdminOverview {
  shops: { total: number; active: number; suspended: number };
  tickets: { open: number; waiting: number; resolved: number };
  recentShops: AdminShopSummary[];
  openTickets: AdminTicketSummary[];
}

export interface ShopDetails {
  name: string;
  phone: string;
}

export interface ProductCreateInput {
  name: string;
  category: string;
  description: string;
  visible: boolean;
  variants: Array<{ size: string; colour: string; price: number; stock: number }>;
}
export type ProductCreateResult = { ok: true } | { ok: false };
export type SupportCreateResult = { ok: true; ticketId: string } | { ok: false };

export type OrderStatus = "draft" | "confirmed" | "cancelled";

export interface OrderItemSummary {
  id: string;
  variantId: string;
  name: string;
  size: string;
  colour: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface OrderSummary {
  id: string;
  orderNumber: number;
  customerName: string;
  customerPhone: string;
  status: OrderStatus;
  subtotal: number;
  deliveryCharge: number;
  total: number;
  conversationId: string | null;
  createdAt: string;
  confirmedAt: string | null;
  cancelledAt: string | null;
  items: OrderItemSummary[];
}

export interface OrderStockVariant {
  variantId: string;
  productId: string;
  productName: string;
  size: string;
  colour: string;
  price: number;
  stock: number;
}

export interface OrderLineInput {
  variantId: string;
  quantity: number;
}

export interface OrderCreateInput {
  customerName: string;
  customerPhone: string;
  deliveryCharge: number;
  conversationId: string | null;
  items: OrderLineInput[];
}

export type OrderCreateResult =
  | { ok: true; orderId: string; orderNumber: number }
  | { ok: false };

export type OrderConfirmResult =
  | { ok: true }
  | { ok: false; reason: "insufficient_stock" | "unknown" };
export interface RealProductSummary {
  id: string;
  name: string;
  category: string;
  is_visible: boolean;
}

export type CatalogueStatus = "all" | "active" | "hidden" | "low";

export interface CatalogueProductPhoto {
  id: string;
  object_name: string;
  sort_order: number;
  url: string | null;
}

export interface CatalogueProductVariant {
  id: string;
  size: string;
  colour: string;
  unit_price: number;
  stock_quantity: number;
  updated_at: string;
}

export interface CatalogueProduct {
  id: string;
  name: string;
  category: string;
  description: string;
  updated_at: string;
  is_visible: boolean;
  product_variants: CatalogueProductVariant[];
  photos: CatalogueProductPhoto[];
}

export interface ShopPolicyInput {
  deliveryTime: string;
  deliveryCharge: number;
  returnsPolicy: string;
}

export interface SupportTicketInput { subject: string; body: string }
export interface SupportReplyInput { ticketId: string; body: string }

export interface OwnerProvisionInput {
  email: string;
  password: string;
  ownerName: string;
  shopName: string;
  phone: string;
}
export type OwnerProvisionResult =
  | { status: "success" }
  | { status: "invalid" | "unauthorized" | "unavailable" | "review" | "duplicate" | "weak_password" | "rate_limited" }
  | { status: "partial"; userId: string };
