import { z } from "zod";
import { createHash } from "node:crypto";
import { createLead, FmsError } from "@/lib/fms";
import { allow, clientKey } from "@/lib/ratelimit";
import { firstIssue, nameSchema, phoneSchema } from "@/lib/validate";

export const dynamic = "force-dynamic";

const Body = z.object({
  name: nameSchema,
  phone: phoneSchema,
  source: z.enum(["website", "instagram"]).default("website"),
  topic: z.enum(["enquiry", "custom-size", "back-in-stock", "not-serviceable", "visit", "instagram"]).default("enquiry"),
  message: z.string().trim().max(160).default(""),
  budget: z.number().int().min(0).max(100_000_000).optional(),
  neededBy: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  website: z.string().optional(), // honeypot: people leave it empty, bots fill it
});

const TOPIC: Record<z.infer<typeof Body>["topic"], string> = {
  enquiry: "Website enquiry",
  "custom-size": "Custom size quote",
  "back-in-stock": "Notify when back in stock",
  "not-serviceable": "Delivery outside our area",
  visit: "Showroom visit",
  instagram: "Instagram enquiry",
};

/** Contact, Instagram, custom-size and back-in-stock forms → a lead in furniture-ms. */
export async function POST(req: Request) {
  if (!allow(`lead:${clientKey(req)}`, 6, 10 * 60_000)) return Response.json({ error: { message: "Too many messages from this connection. Try again later or call us." } }, { status: 429 });
  const p = Body.safeParse(await req.json().catch(() => ({})));
  if (!p.success) return Response.json({ error: { message: firstIssue(p.error) } }, { status: 422 });
  const b = p.data;
  if (b.website) return Response.json({ ok: true });
  const interest = `${TOPIC[b.topic]}: ${b.message}`.slice(0, 200);
  const day = new Date().toISOString().slice(0, 10);
  const ref = `web-${createHash("sha256").update(`${b.phone}|${interest}|${day}`).digest("hex").slice(0, 16)}`;
  try {
    const r = await createLead({ name: b.name, phone: b.phone, source: b.source, interest, budget: b.budget, needed_by: b.neededBy, external_ref: ref }, `dkl-${ref}`);
    return Response.json({ ok: true, lead: r.data.id, existing: (r.data as { existing?: boolean }).existing ?? false });
  } catch (e) {
    const err = e as FmsError;
    if (err.status === 422 && /open lead/i.test(err.message)) return Response.json({ ok: true, existing: true });
    if (err.status === 422) return Response.json({ error: { message: err.message } }, { status: 422 });
    return Response.json({ error: { message: "We could not send your message right now. Call or WhatsApp us instead." } }, { status: 503 });
  }
}
