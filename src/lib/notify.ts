/**
 * Customer messages for each order event: WhatsApp click-to-chat text and an email (subject + text).
 * Email is sent only if RESEND_API_KEY is configured; otherwise the site shows the template with a
 * mailto link. WhatsApp uses wa.me links (no WhatsApp Business API account needed).
 */
import type { ApiOrder, OrderStatus } from "./types";
import { formatINR } from "./money";
import { SITE } from "./site";

export type OrderEvent = "placed" | "payment" | "in_production" | "ready" | "out_for_delivery" | "delivered" | "cancelled";

export function eventFor(o: Pick<ApiOrder, "status" | "deliveries">): OrderEvent {
  const s: OrderStatus = o.status;
  if (s === "cancelled") return "cancelled";
  if (s === "delivered" || s === "closed") return "delivered";
  if (o.deliveries.some((d) => d.status === "out_for_delivery" || d.status === "dispatched")) return "out_for_delivery";
  if (s === "ready" || s === "partly_delivered") return "ready";
  if (s === "in_production") return "in_production";
  return "placed";
}

export function messageFor(ev: OrderEvent, o: Pick<ApiOrder, "number" | "totals" | "promised_date">, name: string, link: string): { whatsapp: string; subject: string; body: string } {
  const hi = `Namaste ${name || "ji"},`;
  const due = o.totals.balance > 0 ? ` Balance due: ${formatINR(o.totals.balance)}.` : " Fully paid.";
  const when = o.promised_date ? ` Expected by ${new Date(`${o.promised_date}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" })}.` : "";
  const lines: Record<OrderEvent, [string, string]> = {
    placed: [`Order ${o.number} placed`, `Thank you for ordering from ${SITE.name}. Your order ${o.number} for ${formatINR(o.totals.total)} is confirmed.${due}${when}`],
    payment: [`Payment received for ${o.number}`, `We have received your payment for order ${o.number}.${due}`],
    in_production: [`${o.number} is being made`, `Your order ${o.number} is in our Panki workshop now.${when}`],
    ready: [`${o.number} is ready`, `Your order ${o.number} is ready. We will call you to fix a delivery slot.${due}`],
    out_for_delivery: [`${o.number} is on the way`, `Your order ${o.number} is out for delivery today. Our fitters will assemble it.${due}`],
    delivered: [`${o.number} delivered`, `Your order ${o.number} has been delivered. Please report any damage within 7 days. We hope you love it.`],
    cancelled: [`${o.number} cancelled`, `Your order ${o.number} has been cancelled. Any payment is refunded to the original method within 5–7 working days.`],
  };
  const [subject, text] = lines[ev];
  return {
    subject: `${subject} | ${SITE.name}`,
    whatsapp: `${hi} ${text} Track: ${link}`,
    body: `${hi}\n\n${text}\n\nTrack your order: ${link}\n\n${SITE.name}\n${SITE.phone}`,
  };
}

/** Sends the email if a provider is configured. Returns false (and the UI offers mailto) otherwise. */
export async function sendEmail(to: string, subject: string, text: string): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  if (!key || !to) return false;
  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify({ from: process.env.MAIL_FROM ?? `${SITE.name} <onboarding@resend.dev>`, to, subject, text }),
      signal: AbortSignal.timeout(5000),
    });
    return r.ok;
  } catch {
    return false;
  }
}
