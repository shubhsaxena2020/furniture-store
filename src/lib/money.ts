/** Money helpers. All amounts are integer paise and GST-inclusive, as the furniture-ms API returns them. */

const inr = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });
const inr2 = new Intl.NumberFormat("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** ₹1,23,456 (rupees, Indian grouping; paise shown only when not whole or when asked). */
export function formatINR(paise: number, opts: { paise?: boolean } = {}): string {
  const neg = paise < 0;
  const abs = Math.abs(Math.round(paise));
  const s = opts.paise || abs % 100 !== 0 ? inr2.format(abs / 100) : inr.format(abs / 100);
  return `${neg ? "−" : ""}₹${s}`;
}

/** The GST contained in a GST-inclusive amount: amount − amount / (1 + rate). Rounded to the paisa. */
export function gstIncluded(inclusivePaise: number, ratePct: number): number {
  if (ratePct <= 0) return 0;
  return Math.round(inclusivePaise - (inclusivePaise * 100) / (100 + ratePct));
}

/** Taxable value (excl. GST) of an inclusive amount. taxable + gst always equals the inclusive amount. */
export function taxableOf(inclusivePaise: number, ratePct: number): number {
  return inclusivePaise - gstIncluded(inclusivePaise, ratePct);
}

/** Whole-number % off MRP; 0 when there is no saving. Never rounds a real discount up to the next %. */
export function pctOff(price: number, mrp: number): number {
  if (!mrp || mrp <= price) return 0;
  return Math.floor(((mrp - price) / mrp) * 100);
}

/** Standard reducing-balance EMI per month (paise, rounded up so the plan never under-collects). */
export function emi(principalPaise: number, annualRatePct: number, months: number): number {
  if (months <= 0) throw new Error("months must be positive");
  if (annualRatePct === 0) return Math.ceil(principalPaise / months);
  const r = annualRatePct / 12 / 100;
  const f = Math.pow(1 + r, months);
  return Math.ceil((principalPaise * r * f) / (f - 1));
}

/** EMI plans shown on the site: an indicative bank/NBFC rate, never sold as "no-cost". */
export const EMI_RATE_PCT = 14;
export const EMI_TENURES = [3, 6, 9, 12] as const;
export const EMI_MIN_PAISE = 300000; // ₹3,000

export function emiPlans(pricePaise: number) {
  if (pricePaise < EMI_MIN_PAISE) return [];
  return EMI_TENURES.map((m) => {
    const monthly = Math.ceil(emi(pricePaise, EMI_RATE_PCT, m) / 100) * 100; // shown in whole rupees, rounded up
    return { months: m, monthly, interest: monthly * m - pricePaise, total: monthly * m };
  });
}

/** "EMI from ₹x/month": the 12-month plan; null below the EMI minimum. */
export function emiFrom(pricePaise: number): number | null {
  const plans = emiPlans(pricePaise);
  return plans.length ? plans[plans.length - 1].monthly : null;
}

/** Advance for orders with made-to-order lines: 30%, at least ₹5,000, never more than the total; whole rupees. */
export function advanceFor(totalPaise: number): number {
  const a = Math.max(Math.ceil((totalPaise * 0.3) / 100) * 100, 500000);
  return Math.min(a, totalPaise);
}

export const inchesToCm = (inches: number) => Math.round(inches * 2.54);
