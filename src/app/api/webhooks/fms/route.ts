import { revalidateTag } from "next/cache";
import { CATALOG_TAG, orderTag } from "@/lib/fms";
import { parseEvent, verifySignature } from "@/lib/webhook";

export const dynamic = "force-dynamic";

/**
 * Signed webhooks from furniture-ms (order.created, order.status_changed, delivery.scheduled,
 * delivery.completed). The HMAC is checked on the raw body before anything is parsed.
 */
export async function POST(req: Request) {
  const secret = process.env.FMS_WEBHOOK_SECRET;
  if (!secret) return Response.json({ error: "webhooks are not configured" }, { status: 503 });
  if (Number(req.headers.get("content-length") ?? 0) > 64 * 1024) return Response.json({ error: "too large" }, { status: 413 });
  const raw = await req.text();
  if (raw.length > 64 * 1024) return Response.json({ error: "too large" }, { status: 413 });
  if (!verifySignature(raw, req.headers.get("x-signature"), secret)) return Response.json({ error: "bad signature" }, { status: 401 });
  const ev = parseEvent(raw);
  if (!ev) return Response.json({ error: "unknown or stale event" }, { status: 422 });
  const orderId = typeof ev.data.order_id === "string" ? ev.data.order_id : null;
  if (orderId) revalidateTag(orderTag(orderId), { expire: 0 });
  if (ev.event.startsWith("order.")) revalidateTag(CATALOG_TAG, "max");
  console.log("fms webhook", ev.event, orderId ?? "");
  return Response.json({ ok: true, event: ev.event });
}
