import { describe, expect, it } from "vitest";
import { advanceFor, emi, emiFrom, emiPlans, formatINR, gstIncluded, inchesToCm, pctOff, taxableOf } from "@/lib/money";

describe("formatINR", () => {
  it("uses Indian grouping and drops whole paise", () => {
    expect(formatINR(2999900)).toBe("₹29,999");
    expect(formatINR(1234567800)).toBe("₹1,23,45,678");
    expect(formatINR(0)).toBe("₹0");
  });
  it("shows paise when not whole or when asked", () => {
    expect(formatINR(150)).toBe("₹1.50");
    expect(formatINR(100, { paise: true })).toBe("₹1.00");
    expect(formatINR(-50000)).toBe("−₹500");
  });
});

describe("GST inside a GST-inclusive price", () => {
  it("splits 18% exactly", () => {
    // ₹29,999 incl. 18% → taxable 25,422.88, GST 4,576.12
    expect(gstIncluded(2999900, 18)).toBe(457612);
    expect(taxableOf(2999900, 18)).toBe(2542288);
  });
  it("splits 5% (cane, bamboo, jute)", () => {
    expect(gstIncluded(899900, 5)).toBe(42852);
  });
  it("taxable + GST always equals the price, for any amount", () => {
    for (let p = 1; p < 5_000_000; p += 7919) {
      for (const r of [0, 5, 12, 18, 28]) expect(taxableOf(p, r) + gstIncluded(p, r)).toBe(p);
    }
  });
  it("zero rate has no GST", () => expect(gstIncluded(10000, 0)).toBe(0));
});

describe("discount", () => {
  it("floors the percentage and never shows a negative discount", () => {
    expect(pctOff(2999900, 3449900)).toBe(13);
    expect(pctOff(100, 100)).toBe(0);
    expect(pctOff(120, 100)).toBe(0);
    expect(pctOff(100, 0)).toBe(0);
  });
});

describe("EMI", () => {
  it("matches the reducing-balance formula (₹1,00,000 at 14% for 12 months ≈ ₹8,979)", () => {
    const r = 0.14 / 12;
    const exact = (10_000_000 * r * (1 + r) ** 12) / ((1 + r) ** 12 - 1);
    expect(emi(10_000_000, 14, 12)).toBe(Math.ceil(exact));
    expect(Math.round(exact / 100)).toBe(8979);
  });
  it("interest-free EMI divides evenly (rounded up)", () => {
    expect(emi(1000, 0, 3)).toBe(334);
  });
  it("plans always collect at least the principal and show the interest", () => {
    for (const plan of emiPlans(4599900)) {
      expect(plan.total).toBeGreaterThanOrEqual(4599900);
      expect(plan.interest).toBe(plan.total - 4599900);
    }
  });
  it("no EMI below ₹3,000; from-price is the 12-month plan", () => {
    expect(emiFrom(299900)).toBeNull();
    expect(emiFrom(3299900)).toBe(Math.ceil(emi(3299900, 14, 12) / 100) * 100);
    expect(emiFrom(3299900)! % 100).toBe(0); // shown in whole rupees
  });
  it("rejects zero months", () => expect(() => emi(100, 14, 0)).toThrow());
});

describe("made-to-order advance", () => {
  it("is 30% rounded up to the rupee, at least ₹5,000, at most the total", () => {
    expect(advanceFor(4500000)).toBe(1350000);
    expect(advanceFor(1000000)).toBe(500000);
    expect(advanceFor(300000)).toBe(300000);
    expect(advanceFor(3333333)).toBe(1000000);
  });
});

it("converts inches to cm", () => expect(inchesToCm(78)).toBe(198));
