import { afterEach, describe, expect, it, vi } from "vitest";
import { FmsError, fmsFetch } from "@/lib/fms";

const ok = (body: unknown) => new Response(JSON.stringify(body), { status: 200, headers: { "content-type": "application/json" } });

describe("furniture-ms client", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("retries a GET once when the back office times out, then succeeds", async () => {
    vi.stubEnv("FMS_API_KEY", "fms_abcdefgh_" + "x".repeat(32));
    const f = vi.fn().mockRejectedValueOnce(Object.assign(new Error("timeout"), { name: "TimeoutError" })).mockResolvedValueOnce(ok({ data: [1] }));
    vi.stubGlobal("fetch", f);
    const r = await fmsFetch<{ data: number[] }>("/categories", { revalidate: false });
    expect(r.data.data).toEqual([1]);
    expect(f).toHaveBeenCalledTimes(2);
    expect(f.mock.calls[0][1].headers.authorization).toMatch(/^Bearer fms_/);
  });

  it("does not retry a 4xx, and maps the API error body", async () => {
    vi.stubEnv("FMS_API_KEY", "fms_abcdefgh_" + "x".repeat(32));
    const f = vi.fn().mockResolvedValue(new Response(JSON.stringify({ error: { code: "not_found", message: "Order not found." } }), { status: 404 }));
    vi.stubGlobal("fetch", f);
    await expect(fmsFetch("/orders/x", { revalidate: false })).rejects.toMatchObject({ status: 404, code: "not_found" });
    expect(f).toHaveBeenCalledTimes(1);
  });

  it("never retries a POST (the caller retries with the same Idempotency-Key) and refuses a POST without one", async () => {
    vi.stubEnv("FMS_API_KEY", "fms_abcdefgh_" + "x".repeat(32));
    const f = vi.fn().mockRejectedValue(Object.assign(new Error("reset"), { name: "TypeError" }));
    vi.stubGlobal("fetch", f);
    await expect(fmsFetch("/orders", { method: "POST", body: {}, idempotencyKey: "dkw-test-123" })).rejects.toBeInstanceOf(FmsError);
    expect(f).toHaveBeenCalledTimes(1);
    expect(f.mock.calls[0][1].headers["idempotency-key"]).toBe("dkw-test-123");
    await expect(fmsFetch("/orders", { method: "POST", body: {} })).rejects.toThrow(/Idempotency-Key/);
  });

  it("reports a missing key as not configured instead of calling out", async () => {
    vi.stubEnv("FMS_API_KEY", "");
    const f = vi.fn();
    vi.stubGlobal("fetch", f);
    await expect(fmsFetch("/categories")).rejects.toMatchObject({ code: "not_configured" });
    expect(f).not.toHaveBeenCalled();
  });
});
