/**
 * Idempotent order placement against furniture-ms.
 *
 * - `external_ref` (DKW-YYMMDD-XXXXXX) identifies the shopper's checkout; furniture-ms keeps it unique,
 *   so a retry after a lost response returns the same order instead of a second one.
 * - The Idempotency-Key is derived from external_ref + a hash of the exact body: retrying the same request
 *   replays the stored response; changing the cart after a 409 sends a new key (no order existed).
 * - After an order is created the caller rotates external_ref so the next checkout starts fresh.
 */
import { createHash, randomBytes } from "node:crypto";
import type { ApiOrder } from "./types";

export function newExternalRef(now = new Date(), rand: () => string = () => randomBytes(4).toString("hex").slice(0, 6).toUpperCase()): string {
  const ist = new Date(now.getTime() + 5.5 * 3600_000);
  const ymd = ist.toISOString().slice(2, 10).replace(/-/g, "");
  return `DKW-${ymd}-${rand()}`;
}

export const EXTERNAL_REF_RE = /^DKW-\d{6}-[0-9A-F]{6}$/;

/** Stable JSON (sorted keys) so the same logical body always hashes the same. */
export function stableJson(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(stableJson).join(",")}]`;
  if (v && typeof v === "object") {
    return `{${Object.keys(v as object)
      .sort()
      .filter((k) => (v as Record<string, unknown>)[k] !== undefined)
      .map((k) => `${JSON.stringify(k)}:${stableJson((v as Record<string, unknown>)[k])}`)
      .join(",")}}`;
  }
  return JSON.stringify(v);
}

export function idempotencyKey(externalRef: string, body: unknown): string {
  const h = createHash("sha256").update(stableJson(body)).digest("hex").slice(0, 12);
  return `dkw-${externalRef}-${h}`;
}

export type PlaceResult =
  | { ok: true; order: ApiOrder; created: boolean; replayed: boolean }
  | { ok: false; kind: "out_of_stock"; items: { sku: string; requested: number; available: number }[]; message: string }
  | { ok: false; kind: "in_progress" | "invalid" | "unavailable"; message: string; retryable: boolean };

type ErrLike = { status?: number; code?: string; message?: string; details?: Record<string, unknown> };

export type CreateOrderFn = (body: { external_ref: string } & Record<string, unknown>, key: string) => Promise<{ status: number; data: ApiOrder; replayed: boolean }>;

export async function placeOrder(create: CreateOrderFn, body: { external_ref: string } & Record<string, unknown>): Promise<PlaceResult> {
  const key = idempotencyKey(body.external_ref, body);
  try {
    const r = await create(body, key);
    return { ok: true, order: r.data, created: r.status === 201, replayed: r.replayed || r.status === 200 };
  } catch (e) {
    const err = e as ErrLike;
    if (err.status === 409 && err.code === "out_of_stock") {
      const items = Array.isArray(err.details?.items) ? (err.details.items as { sku: string; requested: number; available: number }[]) : [];
      return { ok: false, kind: "out_of_stock", items, message: "Some items sold out while you were checking out." };
    }
    if (err.status === 409) return { ok: false, kind: "in_progress", message: "Your order is still being placed. Wait a moment and try again.", retryable: true };
    if (err.status && err.status >= 400 && err.status < 500 && err.status !== 429) {
      return { ok: false, kind: "invalid", message: err.message ?? "The order was not accepted.", retryable: false };
    }
    return { ok: false, kind: "unavailable", message: "We could not reach our order desk. Try again; you will not be charged twice.", retryable: true };
  }
}

/** Applies a 409 out_of_stock answer to the cart: lower quantities to what is left, drop sold-out lines. */
export function applyShortfall(lines: { sku: string; qty: number }[], items: { sku: string; available: number }[]) {
  const left = new Map(items.map((i) => [i.sku, Math.max(0, i.available)]));
  return lines.flatMap((l) => {
    if (!left.has(l.sku)) return [l];
    const a = left.get(l.sku)!;
    return a > 0 ? [{ sku: l.sku, qty: Math.min(l.qty, a) }] : [];
  });
}
