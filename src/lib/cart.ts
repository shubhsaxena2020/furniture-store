/**
 * Cart maths, shared by the browser (local storage) and the server (signed cookie). Prices never come
 * from the client: `priceCart` looks every SKU up in the catalogue.
 */
import { advanceFor, gstIncluded } from "./money";

export const MAX_QTY = 20;
export const MAX_LINES = 30;
export const COD_LIMIT_PAISE = 10_000_000; // ₹1,00,000

export type CartLine = { sku: string; qty: number };
export type Cart = { lines: CartLine[]; updatedAt: number };

export const emptyCart = (): Cart => ({ lines: [], updatedAt: 0 });

const clampQty = (q: number) => Math.max(1, Math.min(MAX_QTY, Math.floor(Number.isFinite(q) ? q : 1)));
const SKU_RE = /^[A-Z0-9][A-Z0-9-]{2,31}$/;

export function addLine(cart: Cart, sku: string, qty = 1, now = Date.now()): Cart {
  if (!SKU_RE.test(sku)) return cart;
  const existing = cart.lines.find((l) => l.sku === sku);
  if (existing) return { lines: cart.lines.map((l) => (l.sku === sku ? { sku, qty: clampQty(l.qty + qty) } : l)), updatedAt: now };
  if (cart.lines.length >= MAX_LINES) return cart;
  return { lines: [...cart.lines, { sku, qty: clampQty(qty) }], updatedAt: now };
}

export function setQty(cart: Cart, sku: string, qty: number, now = Date.now()): Cart {
  if (qty <= 0) return removeLine(cart, sku, now);
  return { lines: cart.lines.map((l) => (l.sku === sku ? { sku, qty: clampQty(qty) } : l)), updatedAt: now };
}

export function removeLine(cart: Cart, sku: string, now = Date.now()): Cart {
  return { lines: cart.lines.filter((l) => l.sku !== sku), updatedAt: now };
}

/** Sanitises anything parsed from storage or a cookie into a valid cart (dedupes SKUs, clamps quantities). */
export function normalizeCart(raw: unknown): Cart {
  const c = raw as Partial<Cart> | null;
  if (!c || !Array.isArray(c.lines)) return emptyCart();
  const seen = new Map<string, number>();
  for (const l of c.lines) {
    if (!l || typeof l.sku !== "string" || !SKU_RE.test(l.sku)) continue;
    seen.set(l.sku, clampQty((seen.get(l.sku) ?? 0) + Number(l.qty)));
    if (seen.size >= MAX_LINES) break;
  }
  return { lines: [...seen].map(([sku, qty]) => ({ sku, qty })), updatedAt: Number(c.updatedAt) || 0 };
}

/** Browser copy vs server-session copy: the most recently changed one wins. */
export function mergeCarts(local: Cart, server: Cart): Cart {
  return local.updatedAt >= server.updatedAt ? local : server;
}

export type Lookup = (sku: string) =>
  | { product: { slug: string; name: string; kind: "stock" | "made_to_order" | "both"; gst_rate: number; lead_days: number; category: { slug: string } }; variant: { sku: string; name: string; price: number; mrp: number; available: number } }
  | undefined;

export type PricedLine = {
  sku: string;
  qty: number;
  slug: string;
  name: string;
  variantName: string;
  unitPrice: number;
  unitMrp: number;
  lineTotal: number;
  lineMrp: number;
  gstRate: number;
  gst: number;
  available: number;
  madeToOrder: boolean;
  leadDays: number;
  /** stock-only product and not enough units */
  short: boolean;
};

export type PricedCart = {
  lines: PricedLine[];
  unknown: string[];
  count: number;
  subtotal: number;
  mrpTotal: number;
  savings: number;
  gstByRate: { rate: number; amount: number }[];
  gst: number;
  delivery: number;
  total: number;
  hasMadeToOrder: boolean;
  hasShort: boolean;
};

export function priceCart(cart: Cart, lookup: Lookup, stock?: Map<string, number>): PricedCart {
  const lines: PricedLine[] = [];
  const unknown: string[] = [];
  for (const l of cart.lines) {
    const hit = lookup(l.sku);
    if (!hit) {
      unknown.push(l.sku);
      continue;
    }
    const { product: p, variant: v } = hit;
    const available = stock?.get(l.sku) ?? v.available;
    const enough = available >= l.qty;
    const lineTotal = v.price * l.qty;
    lines.push({
      sku: l.sku,
      qty: l.qty,
      slug: p.slug,
      name: p.name,
      variantName: v.name,
      unitPrice: v.price,
      unitMrp: Math.max(v.mrp, v.price),
      lineTotal,
      lineMrp: Math.max(v.mrp, v.price) * l.qty,
      gstRate: p.gst_rate,
      gst: gstIncluded(lineTotal, p.gst_rate),
      available,
      madeToOrder: !enough && p.kind !== "stock",
      leadDays: p.lead_days,
      short: !enough && p.kind === "stock",
    });
  }
  const rates = new Map<number, number>();
  for (const l of lines) rates.set(l.gstRate, (rates.get(l.gstRate) ?? 0) + l.gst);
  const subtotal = lines.reduce((a, l) => a + l.lineTotal, 0);
  const mrpTotal = lines.reduce((a, l) => a + l.lineMrp, 0);
  return {
    lines,
    unknown,
    count: lines.reduce((a, l) => a + l.qty, 0),
    subtotal,
    mrpTotal,
    savings: mrpTotal - subtotal,
    gstByRate: [...rates].sort((a, b) => a[0] - b[0]).map(([rate, amount]) => ({ rate, amount })),
    gst: lines.reduce((a, l) => a + l.gst, 0),
    delivery: 0,
    total: subtotal,
    hasMadeToOrder: lines.some((l) => l.madeToOrder),
    hasShort: lines.some((l) => l.short),
  };
}

export type PayMode = "upi" | "cod" | "advance";

/** Which payment modes a cart allows, and what is charged online for each. */
export function paymentOptions(c: Pick<PricedCart, "total" | "hasMadeToOrder">): { mode: PayMode; payNow: number; allowed: boolean; why?: string }[] {
  return [
    { mode: "upi", payNow: c.total, allowed: c.total > 0 },
    {
      mode: "cod",
      payNow: 0,
      allowed: !c.hasMadeToOrder && c.total > 0 && c.total <= COD_LIMIT_PAISE,
      why: c.hasMadeToOrder ? "Made-to-order pieces need an advance." : c.total > COD_LIMIT_PAISE ? "Pay on delivery is available up to ₹1,00,000." : undefined,
    },
    { mode: "advance", payNow: advanceFor(c.total), allowed: c.hasMadeToOrder, why: c.hasMadeToOrder ? undefined : "Only for orders with made-to-order pieces." },
  ];
}
