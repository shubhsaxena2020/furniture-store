import { z } from "zod";
import { revalidateTag } from "next/cache";
import { normalizeCart, paymentOptions, type PayMode } from "@/lib/cart";
import { priceCartView } from "@/lib/cart-server";
import { newExternalRef, placeOrder } from "@/lib/checkout";
import { checkPincode, estimateDelivery } from "@/lib/delivery";
import { CATALOG_TAG, createOrder, type OrderRequest } from "@/lib/fms";
import { formatINR } from "@/lib/money";
import { checkoutRef, rememberOrder, rotateCheckoutRef, writeAccount, writeCart } from "@/lib/session";
import { orderToken } from "@/lib/sign";
import { emailSchema, firstIssue, gstinSchema, nameSchema, optional, phoneSchema, pincodeSchema } from "@/lib/validate";
import { allow, clientKey } from "@/lib/ratelimit";

export const dynamic = "force-dynamic";

const Body = z.object({
  name: nameSchema,
  phone: phoneSchema,
  email: optional(emailSchema),
  address: z.string().trim().min(8, "Enter the full delivery address (house, street, area).").max(240),
  city: z.string().trim().min(2, "Enter the city.").max(60),
  pincode: pincodeSchema,
  gstin: optional(gstinSchema),
  payMode: z.enum(["upi", "cod", "advance"]),
  instructions: z.string().trim().max(200).optional(),
  consentWhatsapp: z.boolean().default(false),
  saveDetails: z.boolean().default(false),
  cart: z.unknown(),
});

const MODE_LABEL: Record<PayMode, string> = { upi: "UPI (full, online)", cod: "Pay on delivery", advance: "Advance online, balance before dispatch" };

export async function POST(req: Request) {
  try {
    return await checkout(req);
  } catch {
    return Response.json({ error: { code: "unavailable", message: "Our order desk is not answering right now. Try again in a minute; you will not be charged twice.", retryable: true } }, { status: 503 });
  }
}

async function checkout(req: Request) {
  if (!allow(`co:${clientKey(req)}`, 12, 60_000)) return Response.json({ error: { code: "rate_limited", message: "Too many attempts. Wait a minute and try again." } }, { status: 429 });
  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return Response.json({ error: { code: "invalid", message: firstIssue(parsed.error) } }, { status: 422 });
  const b = parsed.data;
  const cart = normalizeCart(b.cart);
  if (!cart.lines.length) return Response.json({ error: { code: "empty", message: "Your cart is empty." } }, { status: 422 });

  const pin = checkPincode(b.pincode);
  if (!pin.ok) return Response.json({ error: { code: "not_serviceable", message: pin.reason === "invalid" ? "Enter a valid pincode." : "We do not deliver to this pincode yet. Leave your number on the contact page and we will call you." } }, { status: 422 });

  const priced = await priceCartView(cart, true);
  if (priced.unknown.length) return Response.json({ error: { code: "unknown_items", message: "Some items are no longer sold online. Remove them from the cart.", details: { skus: priced.unknown } } }, { status: 409 });
  if (priced.hasShort) {
    const items = priced.lines.filter((l) => l.short).map((l) => ({ sku: l.sku, requested: l.qty, available: l.available }));
    return Response.json({ error: { code: "out_of_stock", message: "Some items have sold out.", details: { items } } }, { status: 409 });
  }
  const opt = paymentOptions(priced).find((o) => o.mode === b.payMode)!;
  if (!opt.allowed) return Response.json({ error: { code: "pay_mode", message: opt.why ?? "Choose another payment option." } }, { status: 422 });

  const date = estimateDelivery(priced.lines.map((l) => ({ madeToOrder: l.madeToOrder, leadDays: l.leadDays })), pin.zone);
  const ref = await checkoutRef(() => newExternalRef());
  const address = `${b.address}, ${b.city}`;
  const notes = [`Website order ${ref}.`, `Payment: ${MODE_LABEL[b.payMode]}${b.payMode !== "cod" ? ` (${formatINR(opt.payNow)} online, SANDBOX test mode)` : ""}.`, `Zone ${pin.zone.id} (${pin.zone.area}).`, b.gstin ? `GSTIN ${b.gstin}.` : "", b.consentWhatsapp ? "WhatsApp updates: yes." : "WhatsApp updates: no.", b.instructions ? `Customer note: ${b.instructions}` : ""].filter(Boolean).join(" ").slice(0, 500);
  const body: OrderRequest = {
    external_ref: ref,
    customer: { name: b.name, phone: b.phone, ...(b.email ? { email: b.email } : {}), address, city: b.city, pincode: b.pincode, state_code: "09", ...(b.gstin ? { gstin: b.gstin } : {}), marketing_ok: b.consentWhatsapp },
    lines: priced.lines.map((l) => ({ sku: l.sku, qty: l.qty })),
    delivery: { address, pincode: b.pincode, preferred_date: date },
    notes,
  };
  const r = await placeOrder((x, key) => createOrder(x as OrderRequest, key), body);
  if (!r.ok) {
    if (r.kind === "out_of_stock") return Response.json({ error: { code: "out_of_stock", message: r.message, details: { items: r.items } } }, { status: 409 });
    return Response.json({ error: { code: r.kind, message: r.message, retryable: r.retryable } }, { status: r.kind === "invalid" ? 422 : 503 });
  }
  const o = r.order;
  await rotateCheckoutRef();
  await rememberOrder({ id: o.id, number: o.number, ref, total: o.totals.total, date: o.order_date });
  await writeCart({ lines: [], updatedAt: Date.now() });
  if (b.saveDetails) await writeAccount({ name: b.name, phone: b.phone, email: b.email, address: b.address, city: b.city, pincode: b.pincode, gstin: b.gstin });
  revalidateTag(CATALOG_TAG, "max");
  return Response.json({ orderId: o.id, number: o.number, ref, token: orderToken(o.id), payMode: b.payMode, payNow: opt.payNow, total: o.totals.total, replayed: r.replayed }, { status: r.created ? 201 : 200 });
}
