import { checkPincode, estimateDelivery, formatDay } from "@/lib/delivery";

/** Serviceability and an estimated delivery date for a pincode (and optionally a made-to-order lead time). */
export async function GET(req: Request) {
  const u = new URL(req.url);
  const r = checkPincode(u.searchParams.get("pin") ?? "");
  if (!r.ok) return Response.json(r);
  const lead = Math.max(0, Math.min(60, Number(u.searchParams.get("lead") ?? 0) || 0));
  const mto = u.searchParams.get("mto") === "1";
  const date = estimateDelivery([{ madeToOrder: mto, leadDays: lead }], r.zone);
  return Response.json({ ...r, date, dateLabel: formatDay(date) }, { headers: { "cache-control": "public, max-age=3600" } });
}
