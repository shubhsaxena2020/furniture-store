/** Shapes returned by the furniture-ms Website API v1 (money in integer paise, GST-inclusive). */

export type Dims = { l: number; w: number; h: number; unit: "in" };

export type ApiVariant = {
  id: string;
  sku: string;
  name: string;
  options: Record<string, string>;
  price: number;
  mrp: number;
  currency: "INR";
  dims: Dims | null;
  available: number;
  made_to_order: boolean;
};

export type ApiProduct = {
  id: string;
  code: string;
  slug: string;
  name: string;
  category: { slug: string; name: string };
  kind: "stock" | "made_to_order" | "both";
  description: string;
  specs: { k: string; v: string }[];
  hsn: string;
  gst_rate: number;
  prices_include_gst: true;
  warranty_months: number;
  lead_days: number;
  tags: string[];
  images: string[];
  variants: ApiVariant[];
  updated_at: string;
};

export type ApiCategory = { slug: string; name: string; hsn: string; gst_rate: number; warranty_months: number };

export type ApiStock = { sku: string; found: boolean; available?: number; made_to_order?: boolean; lead_days?: number; ships_in_days?: number | null };

export type OrderStatus = "confirmed" | "in_production" | "ready" | "partly_delivered" | "delivered" | "closed" | "cancelled";

export type ApiOrder = {
  id: string;
  number: string;
  external_ref: string | null;
  status: OrderStatus;
  order_date: string;
  promised_date: string | null;
  currency: "INR";
  totals: { subtotal: number; discount: number; taxable: number; gst: number; total: number; paid: number; balance: number };
  lines: { sku: string | null; description: string; kind: "stock" | "custom" | "service"; qty: number; unit_price: number; hsn: string | null; gst_rate: number; taxable: number; gst: number; amount: number; delivered: number }[];
  invoice: { number: string; date: string; total: number } | null;
  deliveries: { number: string; kind: string; date: string | null; slot: string | null; status: string; delivered_at: string | null }[];
};

export type ApiErrorBody = { error: { code: string; message: string; details?: Record<string, unknown> } };
