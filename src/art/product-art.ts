import type { Product, Variant } from "@/lib/catalog-model";
import { paletteFor } from "./palette";
import { renderArt, type ArtOptions } from "./render";

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return Math.abs(h);
}

const DEFAULTS: Record<string, [number, number, number]> = {
  quilt: [30, 30, 12],
  dohar: [30, 30, 12],
  cushions: [26, 6, 16],
  "table-lamp": [10, 10, 18],
  "wall-shelf": [30, 8, 18],
  mirror: [24, 2, 31],
  rug: [84, 60, 16],
  panelling: [96, 1, 96],
  kitchen: [96, 24, 78],
  bedside: [42, 16, 22],
};

/** Art input for a product variant: type + real dimensions (or typical ones) + colours from the variant. */
export function artInput(p: Pick<Product, "type" | "slug" | "name">, v: Pick<Variant, "options" | "name" | "footprint" | "dims">) {
  const fp = v.footprint;
  const [w, d, h] = fp ? [fp.w, fp.d, fp.h] : DEFAULTS[p.type] ?? (v.dims ? [v.dims.l, v.dims.w, v.dims.h] : [36, 18, 30]);
  return { type: p.type, w, d, h, pal: paletteFor(v.options, v.name), seed: hash(p.slug) % 997, name: p.name };
}

export function productSvg(p: Pick<Product, "type" | "slug" | "name">, v: Pick<Variant, "options" | "name" | "footprint" | "dims">, opts: ArtOptions = {}) {
  return renderArt(artInput(p, v), opts);
}
