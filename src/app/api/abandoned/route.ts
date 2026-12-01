import { z } from "zod";
import { createHash } from "node:crypto";
import { createLead } from "@/lib/fms";
import { formatINR } from "@/lib/money";
import { priceCartView } from "@/lib/cart-server";
import { readCart } from "@/lib/session";
import { nameSchema, phoneSchema } from "@/lib/validate";

export const dynamic = "force-dynamic";

const Body = z.object({ name: nameSchema, phone: phoneSchema, consent: z.literal(true) });

/**
 * Abandoned-checkout reminder record. Sent with navigator.sendBeacon when a shopper who typed a mobile
 * number AND ticked "remind me on WhatsApp" leaves checkout without ordering. It becomes a lead in
 * furniture-ms (one per cart contents per day) for the sales team to follow up.
 */
export async function POST(req: Request) {
  let json: unknown = null;
  try {
    json = JSON.parse(await req.text());
  } catch {
    return new Response(null, { status: 204 });
  }
  const p = Body.safeParse(json);
  if (!p.success) return new Response(null, { status: 204 });
  const cart = await readCart();
  if (!cart.lines.length) return new Response(null, { status: 204 });
  const priced = await priceCartView(cart);
  const items = priced.lines.map((l) => `${l.qty} × ${l.name}${l.variantName !== "Standard" ? ` (${l.variantName})` : ""}`).join("; ");
  const interest = `Abandoned cart ${formatINR(priced.total)}: ${items}`.slice(0, 200);
  const ref = `cart-${createHash("sha256").update(`${p.data.phone}|${JSON.stringify(cart.lines)}|${new Date().toISOString().slice(0, 10)}`).digest("hex").slice(0, 20)}`;
  try {
    await createLead({ name: p.data.name, phone: p.data.phone, source: "website", interest, budget: priced.total, external_ref: ref }, `dka-${ref}`);
  } catch {
    /* an open lead for this number already exists, or the back office is down: nothing more to do */
  }
  return new Response(null, { status: 204 });
}
