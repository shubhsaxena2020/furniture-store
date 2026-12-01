/**
 * Pincode serviceability and delivery-date estimates. The rule matches furniture-ms, which promises
 * today + max(3, longest made-to-order lead) + 2 days; outer zones add transit days and the date is
 * sent to furniture-ms as `preferred_date`, so the promise on the site and in the back office agree.
 */

export type Zone = { id: "A" | "B"; area: string; extraDays: number };

const RULES: [RegExp, Zone][] = [
  [/^2080[0-2]\d$/, { id: "A", area: "Kanpur city", extraDays: 0 }],
  [/^209[1-3]\d\d$/, { id: "B", area: "Kanpur Dehat", extraDays: 1 }],
  [/^2098\d\d$/, { id: "B", area: "Unnao", extraDays: 1 }],
  [/^22[67]\d{3}$/, { id: "B", area: "Lucknow", extraDays: 1 }],
  [/^2097\d\d$/, { id: "B", area: "Kannauj", extraDays: 2 }],
  [/^206[0-2]\d\d$/, { id: "B", area: "Etawah & Auraiya", extraDays: 2 }],
  [/^2126\d\d$/, { id: "B", area: "Fatehpur", extraDays: 2 }],
];

export const PINCODE_RE = /^[1-9]\d{5}$/;

export type Serviceability =
  | { ok: true; pincode: string; zone: Zone; freeDelivery: true; installation: true }
  | { ok: false; pincode: string; reason: "invalid" | "not_served" };

export function checkPincode(raw: string): Serviceability {
  const pincode = (raw ?? "").replace(/\s/g, "");
  if (!PINCODE_RE.test(pincode)) return { ok: false, pincode, reason: "invalid" };
  const hit = RULES.find(([re]) => re.test(pincode));
  if (!hit) return { ok: false, pincode, reason: "not_served" };
  return { ok: true, pincode, zone: hit[1], freeDelivery: true, installation: true };
}

/** Today's date in IST as YYYY-MM-DD. */
export function todayIST(now = new Date()): string {
  return new Date(now.getTime() + 5.5 * 3600_000).toISOString().slice(0, 10);
}

export function addDays(ymd: string, days: number): string {
  const d = new Date(`${ymd}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

const isSunday = (ymd: string) => new Date(`${ymd}T00:00:00Z`).getUTCDay() === 0;

export type EstimateItem = { madeToOrder: boolean; leadDays: number };

/** Delivery date for a set of items to a zone (no deliveries on Sunday). */
export function estimateDelivery(items: EstimateItem[], zone: Zone, today = todayIST()): string {
  const lead = Math.max(3, ...items.filter((i) => i.madeToOrder).map((i) => i.leadDays));
  let d = addDays(today, lead + 2 + zone.extraDays);
  if (isSunday(d)) d = addDays(d, 1);
  return d;
}

export function formatDay(ymd: string): string {
  return new Date(`${ymd}T00:00:00Z`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
}
