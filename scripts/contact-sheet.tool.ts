import { test } from "vitest";
import { readFileSync, writeFileSync } from "node:fs";
import { enrich } from "@/lib/catalog-model";
import { productSvg } from "@/art/product-art";
import type { ApiProduct } from "@/lib/types";

/** Writes an HTML contact sheet of every product drawing (front, measured, plan) for visual review. */
test("contact sheet", () => {
  const src = process.env.CATALOG_JSON!;
  const out = process.env.SHEET_OUT!;
  const all = (JSON.parse(readFileSync(src, "utf8")) as ApiProduct[]).map(enrich);
  const only = process.env.SHEET_CAT;
  const cells = all
    .filter((p) => !only || p.category.slug === only)
    .map((p) => {
      const v = p.variants[p.variants.length - 1];
      const views = (["front", "measured", "plan"] as const).map((view) => {
        const a = productSvg(p, v, { view });
        return `<svg viewBox="${a.viewBox}" width="220" height="165" style="background:#F7F8F4;margin:2px">${a.svg}</svg>`;
      });
      return `<div style="display:inline-block;margin:6px;font:11px sans-serif"><div>${p.code} ${p.name} · ${p.type}</div>${views.join("")}</div>`;
    });
  writeFileSync(out, `<html><body style="background:#E8EBE4">${cells.join("")}</body></html>`);
});
