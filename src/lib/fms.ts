import "server-only";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { ApiCategory, ApiErrorBody, ApiOrder, ApiProduct, ApiStock } from "./types";

/**
 * CI only: with CATALOG_FIXTURE=1 and no key, read the committed catalogue snapshot instead of the
 * live API, so CI needs no secret. Production always has a key and never uses this.
 */
const fixtureMode = () => process.env.CATALOG_FIXTURE === "1" && !process.env.FMS_API_KEY;
function fixture(): ApiProduct[] {
  return JSON.parse(readFileSync(join(process.cwd(), "tests", "fixtures", "products.json"), "utf8")) as ApiProduct[];
}

/**
 * While `next build` runs, products and categories come from the snapshot that
 * scripts/snapshot-catalog.mjs fetched once before the build, so build workers never call the back
 * office in parallel. Request time (and ISR) always uses the live API.
 */
type BuildSnapshot = { products: ApiProduct[]; categories: ApiCategory[] };
let snapshot: BuildSnapshot | null | undefined;
function buildSnapshot(): BuildSnapshot | null {
  if (process.env.NEXT_PHASE !== "phase-production-build") return null;
  if (snapshot === undefined) {
    try {
      snapshot = JSON.parse(readFileSync(join(process.cwd(), ".build-catalog", "catalog.json"), "utf8")) as BuildSnapshot;
    } catch {
      snapshot = null;
    }
  }
  return snapshot;
}

/**
 * Server-side client for the furniture-ms Website API v1. The key never reaches the browser:
 * this module is `server-only` and reads FMS_API_KEY from the environment at call time.
 */

export class FmsError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: Record<string, unknown>,
  ) {
    super(message);
  }
}

export const CATALOG_TAG = "catalog";
export const orderTag = (id: string) => `order:${id}`;

function config() {
  const base = process.env.FMS_API_BASE ?? "https://furniture-ms-one.vercel.app/api/v1";
  const key = process.env.FMS_API_KEY;
  if (!key) throw new FmsError(503, "not_configured", "The store is not connected to the back office (FMS_API_KEY is not set).");
  return { base: base.replace(/\/$/, ""), key };
}

type Init = { method?: "GET" | "POST"; body?: unknown; idempotencyKey?: string; revalidate?: number | false; tags?: string[]; timeoutMs?: number };

/**
 * While `next build` runs, a back office that is down must be asked as little as possible: after one
 * GET has failed for good (its single retry included), every later GET in the same process fails at
 * once with that error, instead of each of the ~200 pages repeating the same failing calls.
 * Never active at request time.
 */
let buildOutage: FmsError | null = null;
const building = () => process.env.NEXT_PHASE === "phase-production-build";

/**
 * GETs are idempotent, so a timeout or a 5xx from a cold back office is retried once. POSTs are not
 * retried here: the caller retries them with the same Idempotency-Key.
 */
export async function fmsFetch<T>(path: string, init: Init = {}): Promise<{ status: number; data: T; replayed: boolean }> {
  const method = init.method ?? "GET";
  if (method !== "GET") return fmsFetchOnce<T>(path, init);
  if (building() && buildOutage) throw buildOutage;
  try {
    return await fmsFetchOnce<T>(path, init);
  } catch (e) {
    const err = e as FmsError;
    if (!(err instanceof FmsError) || err.code === "not_configured" || (err.status < 500 && err.code !== "unreachable")) throw e;
    await new Promise((r) => setTimeout(r, 600));
    try {
      return await fmsFetchOnce<T>(path, init);
    } catch (e2) {
      if (building() && e2 instanceof FmsError && (e2.status >= 500 || e2.code === "unreachable")) buildOutage = e2;
      throw e2;
    }
  }
}

async function fmsFetchOnce<T>(path: string, init: Init = {}): Promise<{ status: number; data: T; replayed: boolean }> {
  const { base, key } = config();
  const method = init.method ?? "GET";
  const headers: Record<string, string> = { authorization: `Bearer ${key}`, accept: "application/json" };
  let body: string | undefined;
  if (method === "POST") {
    headers["content-type"] = "application/json";
    if (!init.idempotencyKey) throw new Error("POST to furniture-ms needs an Idempotency-Key");
    headers["idempotency-key"] = init.idempotencyKey;
    body = JSON.stringify(init.body ?? {});
  }
  const next = method === "GET" && init.revalidate !== false ? { revalidate: init.revalidate ?? 300, tags: init.tags ?? [] } : undefined;
  let res: Response;
  try {
    res = await fetch(`${base}${path}`, {
      method,
      headers,
      body,
      ...(next ? { next } : { cache: "no-store" as const }),
      signal: AbortSignal.timeout(init.timeoutMs ?? (method === "GET" ? 20000 : 25000)),
    });
  } catch (e) {
    throw new FmsError(503, "unreachable", `The back office did not answer (${(e as Error).name}).`);
  }
  const text = await res.text();
  let json: unknown = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    throw new FmsError(502, "bad_response", `Unexpected response from the back office (HTTP ${res.status}).`);
  }
  if (!res.ok) {
    const e = (json as ApiErrorBody | null)?.error;
    throw new FmsError(res.status, e?.code ?? "http_error", e?.message ?? `HTTP ${res.status}`, e?.details);
  }
  return { status: res.status, data: json as T, replayed: res.headers.get("idempotent-replayed") === "true" };
}

/** Every published product (paginated by cursor, 100 per call → 2 calls for the demo catalogue). */
export async function fetchAllProducts(): Promise<ApiProduct[]> {
  if (fixtureMode()) return fixture();
  const snap = buildSnapshot();
  if (snap) return snap.products;
  const out: ApiProduct[] = [];
  let cursor: string | null = null;
  for (let i = 0; i < 20; i++) {
    const q: string = `/products?limit=100${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`;
    const { data } = await fmsFetch<{ data: ApiProduct[]; next_cursor: string | null }>(q, { tags: [CATALOG_TAG] });
    out.push(...data.data);
    cursor = data.next_cursor;
    if (!cursor) break;
  }
  return out;
}

export async function fetchCategories(): Promise<ApiCategory[]> {
  if (fixtureMode()) {
    const seen = new Map<string, ApiCategory>();
    for (const p of fixture()) if (!seen.has(p.category.slug)) seen.set(p.category.slug, { slug: p.category.slug, name: p.category.name, hsn: p.hsn, gst_rate: 18, warranty_months: p.warranty_months });
    return [...seen.values()];
  }
  const snap = buildSnapshot();
  if (snap) return snap.categories;
  return (await fmsFetch<{ data: ApiCategory[] }>("/categories", { tags: [CATALOG_TAG], revalidate: 3600 })).data.data;
}

/** Live availability (not cached): cart, checkout and the PDP refresh. */
export async function fetchStock(skus: string[]): Promise<ApiStock[]> {
  if (!skus.length) return [];
  if (fixtureMode()) {
    const all = fixture().flatMap((p) => p.variants.map((v) => ({ v, p })));
    return skus.map((sku) => {
      const x = all.find((y) => y.v.sku === sku);
      return x ? { sku, found: true, available: x.v.available, made_to_order: x.p.kind !== "stock", lead_days: x.p.lead_days, ships_in_days: x.v.available > 0 ? 2 : null } : { sku, found: false };
    });
  }
  const q = skus.slice(0, 100).map(encodeURIComponent).join(",");
  return (await fmsFetch<{ data: ApiStock[] }>(`/stock?sku=${q}`, { revalidate: false })).data.data;
}

export async function fetchOrder(id: string, fresh = false): Promise<ApiOrder> {
  return (await fmsFetch<{ data: ApiOrder }>(`/orders/${encodeURIComponent(id)}`, fresh ? { revalidate: false } : { revalidate: 30, tags: [orderTag(id)] })).data.data;
}

export type OrderRequest = {
  external_ref: string;
  customer: { name: string; phone: string; email?: string; address?: string; city?: string; pincode?: string; state_code?: string; gstin?: string; marketing_ok?: boolean };
  lines: { sku: string; qty: number }[];
  delivery?: { address?: string; pincode?: string; preferred_date?: string };
  notes?: string;
};

export async function createOrder(body: OrderRequest, idempotencyKey: string) {
  return fmsFetch<ApiOrder>("/orders", { method: "POST", body, idempotencyKey, timeoutMs: 25000 });
}

export async function recordPayment(orderId: string, body: { mode: "upi" | "card" | "bank"; amount: number; reference: string }, idempotencyKey: string) {
  return fmsFetch<{ receipt: string; amount: number; duplicate: boolean; order: ApiOrder }>(`/orders/${encodeURIComponent(orderId)}/payments`, { method: "POST", body, idempotencyKey });
}

export async function cancelOrder(orderId: string, reason: string, idempotencyKey: string) {
  return fmsFetch<ApiOrder>(`/orders/${encodeURIComponent(orderId)}/cancel`, { method: "POST", body: { reason }, idempotencyKey });
}

export type LeadRequest = { name: string; phone: string; source: "website" | "instagram" | "whatsapp" | "other"; interest?: string; budget?: number; needed_by?: string; external_ref?: string };

export async function createLead(body: LeadRequest, idempotencyKey: string) {
  return fmsFetch<{ id: string; stage: string }>("/leads", { method: "POST", body, idempotencyKey });
}
