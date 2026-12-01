import { createHash, createHmac, timingSafeEqual } from "node:crypto";

/** Secret for cookies, order links and payment intents. Production refuses to run without a real one. */
export function storeSecret(): string {
  const s = process.env.STORE_SECRET;
  if (s && s.length >= 32) return s;
  if (process.env.VERCEL_ENV === "production") throw new Error("STORE_SECRET must be set (≥ 32 chars) in production");
  return "dev-only-store-secret-change-me-0123456789abcdef";
}

export function hmac(purpose: string, data: string, secret = storeSecret()): string {
  return createHmac("sha256", `${purpose}:${secret}`).update(data).digest("base64url");
}

export function safeEqual(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export const sha256hex = (s: string) => createHash("sha256").update(s).digest("hex");

/** `<base64url(json)>.<sig>` with a purpose and an expiry (seconds since epoch). */
export function seal(purpose: string, payload: unknown, ttlSec: number, now = Date.now()): string {
  const body = Buffer.from(JSON.stringify({ p: payload, e: Math.floor(now / 1000) + ttlSec })).toString("base64url");
  return `${body}.${hmac(purpose, body).slice(0, 32)}`;
}

export function unseal<T>(purpose: string, token: string | undefined | null, now = Date.now()): T | null {
  if (!token || token.length > 6000) return null;
  const i = token.lastIndexOf(".");
  if (i < 1) return null;
  const body = token.slice(0, i);
  const sig = token.slice(i + 1);
  if (!safeEqual(hmac(purpose, body).slice(0, 32), sig)) return null;
  try {
    const { p, e } = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as { p: T; e: number };
    if (typeof e !== "number" || e < Math.floor(now / 1000)) return null;
    return p;
  } catch {
    return null;
  }
}

/** Private order link token: proves the holder placed (or was sent) the order. */
export const orderToken = (orderId: string) => hmac("order-link", orderId).slice(0, 24);
export const verifyOrderToken = (orderId: string, token: string | null | undefined) => !!token && safeEqual(orderToken(orderId), token);
