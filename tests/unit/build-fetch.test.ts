import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { enrich, PRERENDER_PRODUCT_COUNT, prerenderSlugs } from "@/lib/catalog-model";
import { getStaticProductParams } from "@/lib/catalog";
import type { ApiProduct } from "@/lib/types";

const products = JSON.parse(readFileSync(join(process.cwd(), "tests", "fixtures", "products.json"), "utf8")) as ApiProduct[];
const json = (body: unknown) => new Response(JSON.stringify(body), { status: 200, headers: { "content-type": "application/json" } });

describe("build-time catalogue fetching", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("prerenders only a small, repeatable set of product pages: bestsellers first", () => {
    const all = products.map(enrich);
    const slugs = prerenderSlugs(all);
    expect(slugs).toHaveLength(PRERENDER_PRODUCT_COUNT);
    expect(new Set(slugs).size).toBe(slugs.length);
    expect(all.length).toBeGreaterThan(PRERENDER_PRODUCT_COUNT);
    const best = all.filter((p) => p.bestseller).length;
    const picked = slugs.map((s) => all.find((p) => p.slug === s)!);
    expect(picked.filter((p) => p.bestseller).length).toBe(Math.min(best, PRERENDER_PRODUCT_COUNT));
    expect(prerenderSlugs([...all].reverse())).toEqual(slugs);
  });

  it("generateStaticParams costs one catalogue read (2 pages of 100) and returns 12 slugs", async () => {
    vi.stubEnv("FMS_API_KEY", "fms_abcdefgh_" + "x".repeat(32));
    vi.stubEnv("CATALOG_FIXTURE", "");
    const f = vi.fn(async (url: string) => {
      const u = new URL(url);
      const start = Number(u.searchParams.get("cursor") ?? 0);
      return json({ data: products.slice(start, start + 100), next_cursor: start + 100 < products.length ? String(start + 100) : null });
    });
    vi.stubGlobal("fetch", f);
    const params = await getStaticProductParams();
    expect(params).toHaveLength(PRERENDER_PRODUCT_COUNT);
    expect(f).toHaveBeenCalledTimes(Math.ceil(products.length / 100));
  });

  it("an unreachable or failing back office gives no prerendered pages instead of failing the build", async () => {
    vi.stubEnv("FMS_API_KEY", "fms_abcdefgh_" + "x".repeat(32));
    vi.stubEnv("CATALOG_FIXTURE", "");
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(Object.assign(new Error("connect ECONNREFUSED"), { name: "TypeError" })));
    await expect(getStaticProductParams()).resolves.toEqual([]);
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 503 })));
    await expect(getStaticProductParams()).resolves.toEqual([]);
  });

  it("a missing key (not configured) also degrades to no prerendered pages", async () => {
    vi.stubEnv("FMS_API_KEY", "");
    vi.stubEnv("CATALOG_FIXTURE", "");
    await expect(getStaticProductParams()).resolves.toEqual([]);
  });
});

describe("a back office that is down during `next build`", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("is asked once (plus its one retry); later reads in the process fail at once", async () => {
    vi.stubEnv("FMS_API_KEY", "fms_abcdefgh_" + "x".repeat(32));
    vi.stubEnv("NEXT_PHASE", "phase-production-build");
    vi.resetModules();
    const { fmsFetch, FmsError } = await import("@/lib/fms");
    const f = vi.fn(async () => new Response("{}", { status: 503 }));
    vi.stubGlobal("fetch", f);
    await expect(fmsFetch("/products", { revalidate: false })).rejects.toBeInstanceOf(FmsError);
    expect(f).toHaveBeenCalledTimes(2);
    for (let i = 0; i < 20; i++) await expect(fmsFetch("/categories", { revalidate: false })).rejects.toMatchObject({ status: 503 });
    expect(f).toHaveBeenCalledTimes(2);
  });

  it("does not latch at request time: the next read goes out again", async () => {
    vi.stubEnv("FMS_API_KEY", "fms_abcdefgh_" + "x".repeat(32));
    vi.stubEnv("NEXT_PHASE", "phase-production-server");
    vi.resetModules();
    const { fmsFetch } = await import("@/lib/fms");
    const f = vi.fn(async () => new Response("{}", { status: 503 }));
    vi.stubGlobal("fetch", f);
    await expect(fmsFetch("/products", { revalidate: false })).rejects.toMatchObject({ status: 503 });
    await expect(fmsFetch("/products", { revalidate: false })).rejects.toMatchObject({ status: 503 });
    expect(f).toHaveBeenCalledTimes(4);
  });

  it("a 404 does not latch the outage", async () => {
    vi.stubEnv("FMS_API_KEY", "fms_abcdefgh_" + "x".repeat(32));
    vi.stubEnv("NEXT_PHASE", "phase-production-build");
    vi.resetModules();
    const { fmsFetch } = await import("@/lib/fms");
    const f = vi.fn(async () => new Response(JSON.stringify({ error: { code: "not_found", message: "x" } }), { status: 404 }));
    vi.stubGlobal("fetch", f);
    await expect(fmsFetch("/orders/x", { revalidate: false })).rejects.toMatchObject({ status: 404 });
    await expect(fmsFetch("/orders/y", { revalidate: false })).rejects.toMatchObject({ status: 404 });
    expect(f).toHaveBeenCalledTimes(2);
  });
});
