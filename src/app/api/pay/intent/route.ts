import QRCode from "qrcode";
import { z } from "zod";
import { fetchOrder, FmsError } from "@/lib/fms";
import { advanceFor } from "@/lib/money";
import { gateway } from "@/lib/payments/sandbox";
import { verifyOrderToken } from "@/lib/sign";

export const dynamic = "force-dynamic";

const Body = z.object({ orderId: z.string().uuid(), t: z.string().max(40), mode: z.enum(["upi", "advance"]) });

/** Creates a SANDBOX payment intent for what is due now (full balance, or the remaining advance). */
export async function POST(req: Request) {
  const p = Body.safeParse(await req.json().catch(() => ({})));
  if (!p.success || !verifyOrderToken(p.data.orderId, p.data.t)) return Response.json({ error: { code: "forbidden", message: "This order link is not valid." } }, { status: 403 });
  try {
    const o = await fetchOrder(p.data.orderId, true);
    if (o.status === "cancelled") return Response.json({ error: { code: "cancelled", message: "This order was cancelled." } }, { status: 409 });
    const due = p.data.mode === "advance" ? Math.min(o.totals.balance, Math.max(0, advanceFor(o.totals.total) - o.totals.paid)) : o.totals.balance;
    if (due <= 0) return Response.json({ error: { code: "nothing_due", message: p.data.mode === "advance" ? "The advance is already paid." : "This order is fully paid." } }, { status: 409 });
    const intent = gateway.createIntent({ orderId: o.id, orderNumber: o.number, amount: due });
    const qr = await QRCode.toString(intent.upiUri, { type: "svg", margin: 1, color: { dark: "#23262B", light: "#F7F8F4" } });
    return Response.json({ ...intent, qr, gatewayLabel: gateway.label }, { headers: { "cache-control": "no-store" } });
  } catch (e) {
    const err = e as FmsError;
    return Response.json({ error: { code: err.code ?? "unavailable", message: "We could not load the order. Try again." } }, { status: err.status === 404 ? 404 : 503 });
  }
}
