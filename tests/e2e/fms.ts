import { readFileSync, existsSync } from "node:fs";
import type { APIRequestContext } from "@playwright/test";

/**
 * Verifying orders in furniture-ms from the tests.
 * - Locally, with the key in the git-ignored .env.local: straight to the furniture-ms API.
 * - From GitHub (no secrets there): through the store's own order endpoint, which reads the order
 *   live from furniture-ms on every call (no cache), authorised by the private order link token.
 */
function env(name: string): string | undefined {
  if (process.env[name]) return process.env[name];
  if (existsSync(".env.local")) {
    const m = new RegExp(`^${name}=(.*)$`, "m").exec(readFileSync(".env.local", "utf8"));
    if (m) return m[1].trim();
  }
  return undefined;
}

const key = () => env("FMS_API_KEY");
const base = () => env("FMS_API_BASE") ?? "https://furniture-ms-one.vercel.app/api/v1";

/** Order tests run when the target store can place real (sandbox-paid) orders. */
export const canOrder = () => !!key() || process.env.E2E_LIVE_ORDERS === "1";

export type FmsOrder = { id: string; number: string; external_ref: string; status: string; totals: { total: number; paid: number; balance: number }; lines: { sku: string; qty: number; kind: string }[] };

export async function getOrder(request: APIRequestContext, id: string, token: string): Promise<FmsOrder> {
  if (key()) {
    const r = await fetch(`${base()}/orders/${id}`, { headers: { authorization: `Bearer ${key()}` } });
    if (!r.ok) throw new Error(`furniture-ms GET order → ${r.status}`);
    return ((await r.json()) as { data: FmsOrder }).data;
  }
  const r = await request.get(`/api/orders/${id}?t=${encodeURIComponent(token)}`);
  if (!r.ok()) throw new Error(`store GET order → ${r.status()}`);
  return ((await r.json()) as { data: FmsOrder }).data;
}

export async function cancel(request: APIRequestContext, id: string, token: string): Promise<number> {
  if (key()) {
    const r = await fetch(`${base()}/orders/${id}/cancel`, {
      method: "POST",
      headers: { authorization: `Bearer ${key()}`, "content-type": "application/json", "idempotency-key": `e2e-cleanup-${id}` },
      body: JSON.stringify({ reason: "E2E cleanup" }),
    });
    return r.status;
  }
  const r = await request.post(`/api/orders/${id}/cancel`, { data: { t: token, reason: "E2E cleanup" } });
  return r.status();
}

export const fromUrl = (url: string) => {
  const u = new URL(url);
  return { id: u.pathname.split("/").pop()!, token: u.searchParams.get("t")! };
};
