import { describe, expect, it } from "vitest";
import products from "../fixtures/products.json";
import { enrich, footprintOf, pickVariant, sizeLabelOf, finishLabelOf } from "@/lib/catalog-model";
import { addDays, checkPincode, estimateDelivery, todayIST } from "@/lib/delivery";
import type { ApiProduct } from "@/lib/types";

const all = (products as unknown as ApiProduct[]).map(enrich);
const by = (code: string) => all.find((p) => p.code === code)!;

describe("catalogue enrichment", () => {
  it("classifies every product into a type", () => {
    expect(all.every((p) => p.type && p.typeLabel)).toBe(true);
    expect(by("SF-007").type).toBe("sofa-cum-bed");
    expect(by("SF-002").type).toBe("l-sofa");
    expect(by("WR-006").type).toBe("almirah");
    expect(by("DC-020").type).toBe("bedside");
    expect(by("DC-003").type).toBe("side-table");
    expect(by("CU-013").type).toBe("bunk-bed");
    expect(by("OC-004").type).toBe("chair-visitor");
  });
  it("beds face you from the foot: front width is the API w", () => {
    const fp = by("BD-001").variants.find((v) => v.sizeLabel === "King")!.footprint!;
    expect(fp).toEqual({ w: 78, d: 84, h: 42, approx: false });
    expect(by("SF-001").variants[0].footprint).toEqual({ w: 78, d: 34, h: 33, approx: false });
  });
  it("mattress size comes from the variant name; decor gets an approximate footprint; textiles none", () => {
    const m = by("MT-002");
    expect(m.variants.map((v) => v.footprint)).toEqual([
      { w: 60, d: 78, h: 6, approx: false },
      { w: 72, d: 78, h: 6, approx: false },
    ]);
    expect(by("DC-011").variants[0].footprint?.approx).toBe(true);
    expect(by("DC-004").variants[0].footprint).toBeNull();
    expect(footprintOf(by("DC-019") as unknown as ApiProduct, by("DC-019").variants[0])).toBeNull();
  });
  it("labels sizes and finishes", () => {
    expect(sizeLabelOf(by("MT-001").variants[0])).toBe("Queen");
    expect(finishLabelOf(by("SF-001").variants[0])).toBe("Teal velvet");
    expect(finishLabelOf(by("WR-001").variants[0])).toBe("Frosty white laminate");
    expect(finishLabelOf(by("BD-001").variants[2])).toBe("Walnut PU");
  });
  it("availability: made to order when a 'both' variant has no stock; out of stock for stock-only", () => {
    const custom = by("CU-001");
    expect(custom.variants[0].status).toBe("made_to_order");
    expect(by("MT-016").variants[0].status).toBe("out_of_stock");
    expect(by("BD-011").variants.find((v) => v.available === 0)?.status).toBe("made_to_order");
  });
  it("from-price is the cheapest variant, style vectors sum to ~1", () => {
    const p = by("BD-001");
    expect(p.from).toBe(Math.min(...p.variants.map((v) => v.price)));
    for (const x of all) {
      const sum = Object.values(x.style).reduce((a, b) => a + b, 0);
      expect(sum === 0 || Math.abs(sum - 1) < 0.03).toBe(true);
    }
  });
  it("pickVariant honours ?v= and otherwise prefers a ready variant", () => {
    const p = by("BD-011");
    expect(pickVariant(p, "BD-011-03").sku).toBe("BD-011-03");
    expect(pickVariant(p, "nope").status).toBe("ready");
  });
});

describe("pincode serviceability", () => {
  it("serves Kanpur city free (zone A) and nearby districts (zone B)", () => {
    expect(checkPincode("208001")).toMatchObject({ ok: true, zone: { id: "A", area: "Kanpur city" }, freeDelivery: true });
    expect(checkPincode("226010")).toMatchObject({ ok: true, zone: { id: "B", area: "Lucknow" } });
    expect(checkPincode("209801")).toMatchObject({ ok: true, zone: { area: "Unnao" } });
    expect(checkPincode(" 208 022 ")).toMatchObject({ ok: true, pincode: "208022" });
  });
  it("rejects invalid and unserved pincodes", () => {
    expect(checkPincode("110001")).toEqual({ ok: false, pincode: "110001", reason: "not_served" });
    expect(checkPincode("012345")).toMatchObject({ ok: false, reason: "invalid" });
    expect(checkPincode("20800")).toMatchObject({ ok: false, reason: "invalid" });
    expect(checkPincode("abcdef")).toMatchObject({ ok: false, reason: "invalid" });
  });
});

describe("delivery date", () => {
  const A = { id: "A" as const, area: "Kanpur city", extraDays: 0 };
  const B = { id: "B" as const, area: "Lucknow", extraDays: 1 };
  it("matches furniture-ms: today + max(3, longest lead) + 2, plus zone transit, never a Sunday", () => {
    expect(estimateDelivery([{ madeToOrder: false, leadDays: 0 }], A, "2026-12-01")).toBe("2026-12-07"); // Tue + 5 = Sun → Mon
    expect(estimateDelivery([{ madeToOrder: false, leadDays: 0 }], B, "2026-12-01")).toBe("2026-12-07");
    expect(estimateDelivery([{ madeToOrder: true, leadDays: 18 }, { madeToOrder: false, leadDays: 0 }], A, "2026-12-01")).toBe("2026-12-21");
  });
  it("IST date helpers", () => {
    expect(todayIST(new Date("2026-11-30T19:00:00Z"))).toBe("2026-12-01");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });
});
