import { createHmac } from "node:crypto";
import { safeEqual } from "./sign";

/**
 * furniture-ms signs every webhook body: `X-Signature: sha256=<hex HMAC-SHA256(body, WEBHOOK_SECRET)>`.
 * Verification uses the raw body bytes as received and a constant-time compare.
 */
export function signBody(body: string, secret: string): string {
  return `sha256=${createHmac("sha256", secret).update(body).digest("hex")}`;
}

export function verifySignature(body: string, header: string | null | undefined, secret: string | undefined): boolean {
  if (!secret || secret.length < 16) return false;
  if (!header || !/^sha256=[0-9a-f]{64}$/.test(header)) return false;
  return safeEqual(signBody(body, secret), header);
}

export type WebhookEvent = { event: string; data: Record<string, unknown>; sent_at?: string };

export const WEBHOOK_EVENTS = ["order.created", "order.status_changed", "delivery.scheduled", "delivery.completed"] as const;

/** Parses a verified body; rejects unknown events and events older than 10 minutes (replay window). */
export function parseEvent(body: string, now = Date.now()): WebhookEvent | null {
  try {
    const j = JSON.parse(body) as WebhookEvent;
    if (!j || typeof j.event !== "string" || typeof j.data !== "object" || j.data === null) return null;
    if (!(WEBHOOK_EVENTS as readonly string[]).includes(j.event)) return null;
    if (j.sent_at) {
      const t = Date.parse(j.sent_at);
      if (!Number.isFinite(t) || Math.abs(now - t) > 10 * 60_000) return null;
    }
    return j;
  } catch {
    return null;
  }
}
