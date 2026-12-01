import { describe, expect, it } from "vitest";
import { orderToken, seal, unseal, verifyOrderToken } from "@/lib/sign";
import { parseEvent, signBody, verifySignature } from "@/lib/webhook";
import { sandboxGateway } from "@/lib/payments/sandbox";
import { upiUri } from "@/lib/payments/gateway";

const SECRET = "test-webhook-secret-0123456789abcdef";

describe("webhook HMAC (X-Signature: sha256=<hex>)", () => {
  const body = JSON.stringify({ event: "order.status_changed", data: { order_id: "o1", status: "cancelled" }, sent_at: new Date().toISOString() });
  it("accepts the furniture-ms signature of the raw body", () => {
    expect(verifySignature(body, signBody(body, SECRET), SECRET)).toBe(true);
  });
  it("rejects a tampered body, a wrong secret, a malformed header, a missing secret", () => {
    const sig = signBody(body, SECRET);
    expect(verifySignature(body.replace("cancelled", "delivered"), sig, SECRET)).toBe(false);
    expect(verifySignature(body, sig, "another-secret-0123456789abcdef")).toBe(false);
    expect(verifySignature(body, sig.replace("sha256=", ""), SECRET)).toBe(false);
    expect(verifySignature(body, "sha256=" + "0".repeat(64), SECRET)).toBe(false);
    expect(verifySignature(body, null, SECRET)).toBe(false);
    expect(verifySignature(body, sig, undefined)).toBe(false);
    expect(verifySignature(body, sig, "short")).toBe(false);
  });
  it("matches an HMAC computed independently", async () => {
    const { createHmac } = await import("node:crypto");
    expect(signBody("{}", SECRET)).toBe(`sha256=${createHmac("sha256", SECRET).update("{}").digest("hex")}`);
  });
  it("parses known events and rejects unknown, malformed and stale ones", () => {
    expect(parseEvent(body)?.event).toBe("order.status_changed");
    expect(parseEvent(JSON.stringify({ event: "user.deleted", data: {} }))).toBeNull();
    expect(parseEvent("not json")).toBeNull();
    expect(parseEvent(JSON.stringify({ event: "order.created", data: {}, sent_at: "2020-01-01T00:00:00Z" }))).toBeNull();
    expect(parseEvent(JSON.stringify({ event: "order.created", data: null }))).toBeNull();
  });
});

describe("sealed tokens (cookies, payment intents)", () => {
  it("round-trips, and rejects another purpose, tampering and expiry", () => {
    const t = seal("cart", { a: 1 }, 60, 1_000_000);
    expect(unseal("cart", t, 1_000_000)).toEqual({ a: 1 });
    expect(unseal("other", t, 1_000_000)).toBeNull();
    expect(unseal("cart", t.replace(/^./, (c) => (c === "e" ? "f" : "e")), 1_000_000)).toBeNull();
    expect(unseal("cart", t, 1_000_000 + 61_000)).toBeNull();
    expect(unseal("cart", "garbage", 1)).toBeNull();
  });
  it("order links verify only for their order", () => {
    const tok = orderToken("order-a");
    expect(verifyOrderToken("order-a", tok)).toBe(true);
    expect(verifyOrderToken("order-b", tok)).toBe(false);
    expect(verifyOrderToken("order-a", "")).toBe(false);
  });
});

describe("sandbox payment gateway", () => {
  it("is labelled sandbox and builds an NPCI UPI link with the exact amount", () => {
    const i = sandboxGateway.createIntent({ orderId: "o1", orderNumber: "SO/1", amount: 1350000 });
    expect(sandboxGateway.mode).toBe("sandbox");
    expect(i.reference).toMatch(/^SBX-[0-9A-F]{10}$/);
    expect(i.upiUri).toMatch(/^upi:\/\/pay\?pa=darukala%40demoupi&pn=Darukala%20Furniture%20%28TEST%29&am=13500\.00&cu=INR/);
  });
  it("captures only with a valid intent and a success outcome", () => {
    const i = sandboxGateway.createIntent({ orderId: "o1", orderNumber: "SO/1", amount: 500000 });
    expect(sandboxGateway.confirm(i.token, { outcome: "success" })).toEqual({ status: "captured", orderId: "o1", amount: 500000, reference: i.reference, method: "upi" });
    expect(sandboxGateway.confirm(i.token, { outcome: "failure" }).status).toBe("failed");
    expect(sandboxGateway.confirm(i.token + "x", { outcome: "success" }).status).toBe("invalid");
    expect(sandboxGateway.confirm(i.token, {}).status).toBe("invalid");
  });
  it("refuses non-positive amounts", () => {
    expect(() => sandboxGateway.createIntent({ orderId: "o", orderNumber: "n", amount: 0 })).toThrow();
  });
  it("encodes the UPI note safely", () => {
    expect(upiUri({ vpa: "a@b", payee: "A & B", amount: 100, note: "x&y=z", ref: "R1" })).toContain("tn=x%26y%3Dz");
  });
});
