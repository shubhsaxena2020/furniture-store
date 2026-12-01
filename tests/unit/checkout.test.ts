import { describe, expect, it } from "vitest";
import { applyShortfall, EXTERNAL_REF_RE, idempotencyKey, newExternalRef, placeOrder, stableJson, type CreateOrderFn } from "@/lib/checkout";
import type { ApiOrder } from "@/lib/types";

const order = (id: string, ref: string): ApiOrder => ({
  id,
  number: "SO/26-27/00001",
  external_ref: ref,
  status: "confirmed",
  order_date: "2026-12-01",
  promised_date: "2026-12-06",
  currency: "INR",
  totals: { subtotal: 100, discount: 0, taxable: 85, gst: 15, total: 100, paid: 0, balance: 100 },
  lines: [],
  invoice: null,
  deliveries: [],
});

/** A fake furniture-ms that implements the real idempotency and external_ref rules. */
function fakeFms(opts: { stock?: Record<string, number> } = {}) {
  const byKey = new Map<string, { hash: string; status: number; body: unknown }>();
  const byRef = new Map<string, ApiOrder>();
  let n = 0;
  const calls: string[] = [];
  const create: CreateOrderFn = async (body, key) => {
    calls.push(key);
    const hash = stableJson(body);
    const prev = byKey.get(key);
    if (prev) {
      if (prev.hash !== hash) throw Object.assign(new Error("mismatch"), { status: 409, code: "idempotency_mismatch" });
      if (prev.status >= 400) throw Object.assign(new Error("replayed error"), prev.body as object);
      return { status: prev.status, data: prev.body as ApiOrder, replayed: true };
    }
    const existing = byRef.get(body.external_ref);
    if (existing) {
      byKey.set(key, { hash, status: 200, body: existing });
      return { status: 200, data: existing, replayed: false };
    }
    const lines = body.lines as { sku: string; qty: number }[];
    const short = lines.filter((l) => opts.stock && (opts.stock[l.sku] ?? 0) < l.qty).map((l) => ({ sku: l.sku, requested: l.qty, available: opts.stock![l.sku] ?? 0 }));
    if (short.length) {
      const err = { status: 409, code: "out_of_stock", message: "Some items are out of stock.", details: { items: short } };
      byKey.set(key, { hash, status: 409, body: err });
      throw Object.assign(new Error(err.message), err);
    }
    for (const l of lines) if (opts.stock) opts.stock[l.sku] -= l.qty;
    const o = order(`ord-${++n}`, body.external_ref);
    byRef.set(body.external_ref, o);
    byKey.set(key, { hash, status: 201, body: o });
    return { status: 201, data: o, replayed: false };
  };
  return { create, calls, count: () => n };
}

describe("external_ref and Idempotency-Key", () => {
  it("external_ref has the store format and IST date", () => {
    const r = newExternalRef(new Date("2026-11-30T20:00:00Z"), () => "A1B2C3");
    expect(r).toBe("DKW-261201-A1B2C3");
    expect(EXTERNAL_REF_RE.test(newExternalRef())).toBe(true);
  });
  it("key is stable for the same body regardless of key order, and changes with the body", () => {
    const a = idempotencyKey("DKW-261201-A1B2C3", { external_ref: "x", lines: [{ sku: "A", qty: 1 }], notes: "n" });
    const b = idempotencyKey("DKW-261201-A1B2C3", { notes: "n", lines: [{ qty: 1, sku: "A" }], external_ref: "x" });
    const c = idempotencyKey("DKW-261201-A1B2C3", { external_ref: "x", lines: [{ sku: "A", qty: 2 }], notes: "n" });
    expect(a).toBe(b);
    expect(a).not.toBe(c);
    expect(a).toMatch(/^[A-Za-z0-9:_.-]{8,80}$/);
  });
});

describe("placeOrder", () => {
  const body = (ref: string, qty = 1) => ({ external_ref: ref, customer: { name: "Test Buyer", phone: "9000100001" }, lines: [{ sku: "BD-001-01", qty }] });

  it("a retry after a lost response returns the same order, never a second one", async () => {
    const fms = fakeFms();
    const first = await placeOrder(fms.create, body("DKW-261201-AAAAAA"));
    const retry = await placeOrder(fms.create, body("DKW-261201-AAAAAA"));
    expect(first.ok && retry.ok).toBe(true);
    if (first.ok && retry.ok) {
      expect(retry.order.id).toBe(first.order.id);
      expect(first.created).toBe(true);
      expect(retry.replayed).toBe(true);
    }
    expect(fms.count()).toBe(1);
  });

  it("parallel double-clicks create one order", async () => {
    const fms = fakeFms();
    const rs = await Promise.all([1, 2, 3, 4].map(() => placeOrder(fms.create, body("DKW-261201-BBBBBB"))));
    expect(rs.every((r) => r.ok)).toBe(true);
    expect(new Set(rs.map((r) => (r.ok ? r.order.id : "")))).toEqual(new Set(["ord-1"]));
  });

  it("409 out_of_stock returns what is left; a smaller cart then succeeds with a new key and the same external_ref", async () => {
    const fms = fakeFms({ stock: { "BD-001-01": 1 } });
    const r = await placeOrder(fms.create, body("DKW-261201-CCCCCC", 3));
    expect(r).toMatchObject({ ok: false, kind: "out_of_stock", items: [{ sku: "BD-001-01", requested: 3, available: 1 }] });
    const lines = applyShortfall([{ sku: "BD-001-01", qty: 3 }], r.ok ? [] : (r as { items: { sku: string; available: number }[] }).items);
    expect(lines).toEqual([{ sku: "BD-001-01", qty: 1 }]);
    const again = await placeOrder(fms.create, body("DKW-261201-CCCCCC", 1));
    expect(again.ok).toBe(true);
    expect(new Set(fms.calls).size).toBe(2);
  });

  it("drops sold-out lines from the cart", () => {
    expect(applyShortfall([{ sku: "A", qty: 2 }, { sku: "B", qty: 1 }], [{ sku: "A", available: 0 }])).toEqual([{ sku: "B", qty: 1 }]);
  });

  it("maps errors: in-progress (retryable), validation (not retryable), network (retryable)", async () => {
    const fail = (e: object): CreateOrderFn => async () => {
      throw Object.assign(new Error("x"), e);
    };
    expect(await placeOrder(fail({ status: 409, code: "request_in_progress" }), body("DKW-261201-DDDDDD"))).toMatchObject({ ok: false, kind: "in_progress", retryable: true });
    expect(await placeOrder(fail({ status: 422, code: "unknown_sku", message: "Unknown SKU" }), body("DKW-261201-DDDDDD"))).toMatchObject({ ok: false, kind: "invalid", retryable: false, message: "Unknown SKU" });
    expect(await placeOrder(fail({ status: 503, code: "unreachable" }), body("DKW-261201-DDDDDD"))).toMatchObject({ ok: false, kind: "unavailable", retryable: true });
    expect(await placeOrder(fail({ status: 429, code: "rate_limited" }), body("DKW-261201-DDDDDD"))).toMatchObject({ ok: false, kind: "unavailable" });
  });
});
