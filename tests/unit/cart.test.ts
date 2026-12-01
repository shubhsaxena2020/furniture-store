import { describe, expect, it } from "vitest";
import { addLine, COD_LIMIT_PAISE, emptyCart, MAX_LINES, MAX_QTY, mergeCarts, normalizeCart, paymentOptions, priceCart, removeLine, setQty, type Lookup } from "@/lib/cart";

const P = {
  "BD-001-01": { product: { slug: "mughal-panel-bed", name: "Mughal Panel Bed", kind: "both" as const, gst_rate: 18, lead_days: 18, category: { slug: "beds" } }, variant: { sku: "BD-001-01", name: "Queen, Honey", price: 2999900, mrp: 3449900, available: 3 } },
  "DC-001-01": { product: { slug: "cane-lounge-chair", name: "Cane Lounge Chair", kind: "stock" as const, gst_rate: 5, lead_days: 0, category: { slug: "decor" } }, variant: { sku: "DC-001-01", name: "Standard", price: 899900, mrp: 1029900, available: 2 } },
  "CU-001-01": { product: { slug: "custom-bed", name: "Custom Bed", kind: "made_to_order" as const, gst_rate: 18, lead_days: 20, category: { slug: "custom" } }, variant: { sku: "CU-001-01", name: "Reference size", price: 4500000, mrp: 5179900, available: 0 } },
};
const lookup: Lookup = (sku) => P[sku as keyof typeof P];

describe("cart lines", () => {
  it("adds, merges the same SKU and caps the quantity", () => {
    let c = addLine(emptyCart(), "BD-001-01", 1, 1);
    c = addLine(c, "BD-001-01", 2, 2);
    expect(c.lines).toEqual([{ sku: "BD-001-01", qty: 3 }]);
    c = addLine(c, "BD-001-01", 50, 3);
    expect(c.lines[0].qty).toBe(MAX_QTY);
    expect(c.updatedAt).toBe(3);
  });
  it("ignores malformed SKUs", () => {
    expect(addLine(emptyCart(), "<script>", 1).lines).toHaveLength(0);
    expect(addLine(emptyCart(), "bd-001-01", 1).lines).toHaveLength(0);
  });
  it("setQty clamps, 0 removes; removeLine removes", () => {
    let c = addLine(emptyCart(), "DC-001-01", 1, 1);
    c = setQty(c, "DC-001-01", 7.9, 2);
    expect(c.lines[0].qty).toBe(7);
    expect(setQty(c, "DC-001-01", 0).lines).toHaveLength(0);
    expect(removeLine(c, "DC-001-01").lines).toHaveLength(0);
  });
  it("stops at the line limit", () => {
    let c = emptyCart();
    for (let i = 0; i < MAX_LINES + 5; i++) c = addLine(c, `SKU-${String(i).padStart(3, "0")}`, 1);
    expect(c.lines).toHaveLength(MAX_LINES);
  });
});

describe("normalize and merge", () => {
  it("sanitises stored data", () => {
    const c = normalizeCart({ lines: [{ sku: "BD-001-01", qty: 2 }, { sku: "BD-001-01", qty: 1 }, { sku: "x", qty: 1 }, null, { sku: "DC-001-01", qty: -4 }], updatedAt: "5" });
    expect(c).toEqual({ lines: [{ sku: "BD-001-01", qty: 3 }, { sku: "DC-001-01", qty: 1 }], updatedAt: 5 });
    expect(normalizeCart("garbage")).toEqual(emptyCart());
  });
  it("the most recently changed copy wins (local storage vs server session)", () => {
    const a = { lines: [{ sku: "BD-001-01", qty: 1 }], updatedAt: 10 };
    const b = { lines: [{ sku: "DC-001-01", qty: 1 }], updatedAt: 20 };
    expect(mergeCarts(a, b)).toBe(b);
    expect(mergeCarts(b, a)).toBe(b);
  });
});

describe("priceCart", () => {
  it("prices from the catalogue, never from the client, with a GST breakup per rate", () => {
    const c = priceCart({ lines: [{ sku: "BD-001-01", qty: 2 }, { sku: "DC-001-01", qty: 1 }, { sku: "ZZ-999-99", qty: 1 }], updatedAt: 1 }, lookup);
    expect(c.unknown).toEqual(["ZZ-999-99"]);
    expect(c.subtotal).toBe(2 * 2999900 + 899900);
    expect(c.total).toBe(c.subtotal);
    expect(c.mrpTotal).toBe(2 * 3449900 + 1029900);
    expect(c.savings).toBe(c.mrpTotal - c.subtotal);
    expect(c.gstByRate).toEqual([
      { rate: 5, amount: 42852 },
      { rate: 18, amount: 915224 },
    ]);
    expect(c.gst).toBe(42852 + 915224);
    expect(c.count).toBe(3);
    expect(c.delivery).toBe(0);
  });
  it("marks made-to-order when stock is short on a made-to-order product, and short on stock-only items", () => {
    const stock = new Map([["BD-001-01", 1], ["DC-001-01", 0]]);
    const c = priceCart({ lines: [{ sku: "BD-001-01", qty: 2 }, { sku: "DC-001-01", qty: 1 }, { sku: "CU-001-01", qty: 1 }], updatedAt: 1 }, lookup, stock);
    expect(c.lines.map((l) => [l.sku, l.madeToOrder, l.short])).toEqual([
      ["BD-001-01", true, false],
      ["DC-001-01", false, true],
      ["CU-001-01", true, false],
    ]);
    expect(c.hasMadeToOrder).toBe(true);
    expect(c.hasShort).toBe(true);
  });
});

describe("payment options", () => {
  it("ready-to-ship orders: UPI or pay on delivery up to ₹1,00,000", () => {
    const o = paymentOptions({ total: 899900, hasMadeToOrder: false });
    expect(o.find((x) => x.mode === "cod")).toMatchObject({ allowed: true, payNow: 0 });
    expect(o.find((x) => x.mode === "advance")?.allowed).toBe(false);
    expect(paymentOptions({ total: COD_LIMIT_PAISE + 100, hasMadeToOrder: false }).find((x) => x.mode === "cod")?.allowed).toBe(false);
  });
  it("made-to-order: advance of 30% (min ₹5,000) or full UPI, no pay on delivery", () => {
    const o = paymentOptions({ total: 4500000, hasMadeToOrder: true });
    expect(o.find((x) => x.mode === "advance")).toMatchObject({ allowed: true, payNow: 1350000 });
    expect(o.find((x) => x.mode === "cod")?.allowed).toBe(false);
    expect(o.find((x) => x.mode === "upi")).toMatchObject({ allowed: true, payNow: 4500000 });
  });
});
