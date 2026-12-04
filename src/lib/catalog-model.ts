/**
 * Pure enrichment of the furniture-ms catalogue: product type, seats, footprint, style vector,
 * availability labels and facet values. No I/O, so it is unit-tested directly.
 */
import type { ApiProduct, ApiVariant } from "./types";
import { pctOff } from "./money";

export const STYLES = ["heritage", "classic", "modern", "cosy", "natural"] as const;
export type Style = (typeof STYLES)[number];
export const STYLE_LABEL: Record<Style, string> = {
  heritage: "Heritage carved",
  classic: "Classic",
  modern: "Modern minimal",
  cosy: "Soft & cosy",
  natural: "Natural cane & jute",
};

type TypeDef = { key: string; label: string; re: RegExp; seats?: number; fp?: [number, number, number] };

/** Ordered: first match wins. `fp` = typical front width × depth × height (inches) when the API has no dims. */
const TYPES: Record<string, TypeDef[]> = {
  beds: [
    { key: "four-poster-bed", label: "Four-poster bed", re: /four-poster/i },
    { key: "storage-bed", label: "Hydraulic storage bed", re: /hydraulic/i },
    { key: "box-bed", label: "Box storage bed", re: /box storage/i },
    { key: "carved-bed", label: "Carved bed", re: /carved/i },
    { key: "platform-bed", label: "Platform bed", re: /platform/i },
    { key: "upholstered-bed", label: "Upholstered bed", re: /upholstered/i },
    { key: "kids-bed", label: "Kids bed", re: /kids|single/i },
    { key: "panel-bed", label: "Panel bed", re: /.*/ },
  ],
  sofas: [
    { key: "l-sofa", label: "L-shape sofa", re: /l-shape/i, seats: 5 },
    { key: "sofa-set", label: "Sofa set 3+1+1", re: /3\+1\+1/i, seats: 5 },
    { key: "wooden-sofa", label: "Wooden sofa 3+2", re: /wooden sofa/i, seats: 5 },
    { key: "loveseat", label: "2-seater sofa", re: /2-seater|loveseat/i, seats: 2 },
    { key: "chesterfield", label: "Chesterfield sofa", re: /chesterfield/i, seats: 3 },
    { key: "recliner", label: "Recliner", re: /recliner/i, seats: 1 },
    { key: "sofa-cum-bed", label: "Sofa-cum-bed", re: /sofa-cum-bed|sofa cum bed/i, seats: 3 },
    { key: "sofa-3", label: "3-seater sofa", re: /.*/, seats: 3 },
  ],
  wardrobes: [
    { key: "sliding-wardrobe", label: "Sliding wardrobe", re: /sliding/i },
    { key: "mirror-wardrobe", label: "Wardrobe with mirror", re: /mirror/i },
    { key: "almirah", label: "Sheesham almirah", re: /almirah/i },
    { key: "wardrobe-4", label: "4-door wardrobe", re: /4-door/i },
    { key: "wardrobe-3", label: "3-door wardrobe", re: /3-door/i },
    { key: "wardrobe-2", label: "2-door wardrobe", re: /.*/ },
  ],
  dining: [
    { key: "dining-folding", label: "Folding dining set", re: /folding/i, seats: 4 },
    { key: "dining-marble", label: "Marble-top dining set", re: /marble/i, seats: 6 },
    { key: "dining-bench", label: "Dining set with bench", re: /bench/i, seats: 6 },
    { key: "dining-8", label: "8-seater dining set", re: /8-seater/i, seats: 8 },
    { key: "dining-6", label: "6-seater dining set", re: /6-seater/i, seats: 6 },
    { key: "dining-4", label: "4-seater dining set", re: /.*/, seats: 4 },
  ],
  mattresses: [
    { key: "mattress-memory", label: "Memory foam mattress", re: /memory/i },
    { key: "mattress-pocket", label: "Pocket spring mattress", re: /pocket/i },
    { key: "mattress-latex", label: "Latex mattress", re: /latex/i },
    { key: "mattress-dual", label: "Dual comfort mattress", re: /dual/i },
    { key: "mattress-coir", label: "Coir + foam mattress", re: /coir/i },
    { key: "mattress-eurotop", label: "Euro-top spring mattress", re: /euro/i },
    { key: "mattress-kids", label: "Kids mattress", re: /kids/i },
    { key: "mattress-foam", label: "Bonded foam mattress", re: /.*/ },
  ],
  "office-chairs": [
    { key: "chair-gaming", label: "Gaming chair", re: /gaming/i, fp: [28, 28, 52] },
    { key: "chair-visitor", label: "Visitor chairs", re: /visitor/i, fp: [46, 22, 34] },
    { key: "chair-executive", label: "Executive chair", re: /executive|boss/i, fp: [28, 28, 48] },
    { key: "chair-mesh", label: "Ergonomic mesh chair", re: /mesh/i, fp: [26, 26, 46] },
    { key: "chair-conference", label: "Conference chair", re: /conference/i, fp: [24, 24, 40] },
    { key: "chair-task", label: "Task chair", re: /.*/, fp: [24, 24, 38] },
  ],
  decor: [
    { key: "cane-chair", label: "Lounge chair", re: /cane lounge/i, fp: [28, 30, 32] },
    { key: "bookshelf", label: "Bookshelf", re: /book shelf|bookshelf/i, fp: [30, 12, 60] },
    { key: "bedside", label: "Bedside tables", re: /bedside/i, fp: [42, 16, 22] },
    { key: "side-table", label: "Side table", re: /side table/i, fp: [18, 18, 22] },
    { key: "quilt", label: "Quilt", re: /quilt/i },
    { key: "dohar", label: "Dohar", re: /dohar/i },
    { key: "cushions", label: "Cushions", re: /cushion/i },
    { key: "floor-lamp", label: "Floor lamp", re: /floor lamp/i, fp: [14, 14, 60] },
    { key: "table-lamp", label: "Table lamp", re: /table lamp/i },
    { key: "wall-shelf", label: "Wall shelf", re: /wall shelf/i },
    { key: "mirror", label: "Mirror", re: /mirror/i },
    { key: "coffee-table", label: "Coffee table", re: /coffee table/i, fp: [40, 22, 17] },
    { key: "nesting-tables", label: "Nesting tables", re: /nesting/i, fp: [20, 16, 20] },
    { key: "shoe-rack", label: "Shoe rack", re: /shoe rack/i, fp: [30, 12, 32] },
    { key: "pouffe", label: "Pouffe", re: /pouffe|ottoman/i, fp: [16, 16, 16] },
    { key: "tv-unit", label: "TV unit", re: /tv unit/i, fp: [60, 16, 20] },
    { key: "console", label: "Console table", re: /console/i, fp: [42, 14, 30] },
    { key: "bar-cabinet", label: "Bar cabinet", re: /bar cabinet/i, fp: [36, 18, 42] },
    { key: "study-table", label: "Study table", re: /study table/i, fp: [42, 22, 30] },
    { key: "rug", label: "Rug", re: /rug/i },
    { key: "decor-other", label: "Decor", re: /.*/ },
  ],
  custom: [
    { key: "bunk-bed", label: "Bunk bed", re: /bunk/i },
    { key: "panel-bed", label: "Custom bed", re: /bed/i },
    { key: "kitchen", label: "Kitchen cabinet", re: /kitchen/i },
    { key: "wardrobe-custom", label: "Custom wardrobe", re: /wardrobe/i },
    { key: "sofa-3", label: "Custom sofa", re: /sofa/i, seats: 3 },
    { key: "tv-unit", label: "TV unit", re: /tv unit/i },
    { key: "study-table", label: "Study table", re: /study table/i },
    { key: "shoe-rack", label: "Shoe rack", re: /shoe rack/i },
    { key: "mandir", label: "Pooja mandir", re: /mandir/i },
    { key: "bookshelf", label: "Bookshelf", re: /bookshelf/i },
    { key: "dressing", label: "Dressing table", re: /dressing/i },
    { key: "dining-table", label: "Dining table", re: /dining table/i },
    { key: "workstation", label: "Office workstation", re: /workstation/i },
    { key: "crockery", label: "Crockery unit", re: /crockery/i },
    { key: "panelling", label: "Wall panelling", re: /panelling|paneling/i },
    { key: "cabinet", label: "Custom piece", re: /.*/ },
  ],
};

/** Wall-hung or soft items that take no floor space in the room planner. */
const NO_FOOTPRINT = new Set(["quilt", "dohar", "cushions", "table-lamp", "wall-shelf", "mirror", "rug", "panelling", "kitchen"]);

const STYLE_WORDS: [Style, RegExp][] = [
  ["heritage", /carved|mughal|nawab|rajwada|shahi|four-poster|almirah|wooden sofa|mandir|brass|mirror frame|bar cabinet|banaras/i],
  ["classic", /chesterfield|panel|marble|dining set|console|executive|crockery|dressing|bedside|recliner|conference/i],
  ["modern", /platform|sliding|hydraulic|box storage|ergo|mesh|task|gaming|l-shape|sofa-cum-bed|with mirror|workstation|tv unit|folding|laminate|shoe rack|kids/i],
  ["cosy", /upholstered|velvet|chenille|loveseat|recliner|pouffe|ottoman|cushion|quilt|dohar|sofa set|chesterfield|memory|euro/i],
  ["natural", /cane|rattan|bamboo|jute|mango|coir|latex|bench|wooden|sheesham wall shelf|nesting/i],
];

export type Footprint = { w: number; d: number; h: number; approx: boolean };

export type Variant = ApiVariant & {
  sizeLabel: string | null;
  finishLabel: string | null;
  footprint: Footprint | null;
  pctOff: number;
  status: "ready" | "made_to_order" | "out_of_stock";
};

export type Product = Omit<ApiProduct, "variants"> & {
  variants: Variant[];
  type: string;
  typeLabel: string;
  seats: number | null;
  style: Record<Style, number>;
  topStyle: Style;
  from: number;
  fromMrp: number;
  maxPctOff: number;
  ready: boolean;
  bestseller: boolean;
  woods: string[];
  /** Rank for "popular" sort: bestsellers first, then in-stock depth. */
  popularity: number;
};

function typeOf(p: ApiProduct): TypeDef {
  const list = TYPES[p.category.slug] ?? TYPES.custom;
  return list.find((t) => t.re.test(p.name)) ?? list[list.length - 1];
}

/** "Queen", "King", "Single", or the size option; mattresses carry it in the variant name ("Queen 78×60"). */
export function sizeLabelOf(v: ApiVariant): string | null {
  if (v.options.size && v.options.size !== "Reference size") return v.options.size;
  const m = /^(Single|Double|Queen|King)\b/i.exec(v.name);
  return m ? m[1][0].toUpperCase() + m[1].slice(1).toLowerCase() : null;
}

/** "Teal velvet", "Frosty white laminate", "Walnut PU", "Black". */
export function finishLabelOf(v: ApiVariant): string | null {
  const o = v.options;
  if (o.fabric) return o.colour ? `${o.colour} ${o.fabric.toLowerCase()}` : o.fabric;
  if (o.finish && /laminate/i.test(o.finish)) return `${o.colour ?? ""} laminate`.trim();
  return o.finish ?? o.colour ?? null;
}

/** Front width × depth × height in inches. Beds face you from the foot, so their width is the API `w`. */
export function footprintOf(p: ApiProduct, v: ApiVariant, t: TypeDef = typeOf(p)): Footprint | null {
  if (NO_FOOTPRINT.has(t.key)) return null;
  const bedLike = p.category.slug === "beds" || t.key === "panel-bed";
  if (v.dims) {
    return bedLike ? { w: v.dims.w, d: v.dims.l, h: v.dims.h, approx: false } : { w: v.dims.l, d: v.dims.w, h: v.dims.h, approx: false };
  }
  const mat = /(\d{2})\s*[×x]\s*(\d{2})/.exec(v.name);
  if (p.category.slug === "mattresses" && mat) {
    const thick = /(\d+)\s*in\)/.exec(p.name);
    return { w: Number(mat[2]), d: Number(mat[1]), h: thick ? Number(thick[1]) : 6, approx: false };
  }
  return t.fp ? { w: t.fp[0], d: t.fp[1], h: t.fp[2], approx: true } : null;
}

export function variantStatus(p: ApiProduct, v: ApiVariant): Variant["status"] {
  if (v.available > 0) return "ready";
  return p.kind === "stock" ? "out_of_stock" : "made_to_order";
}

function styleVector(p: ApiProduct): Record<Style, number> {
  const text = `${p.name} ${p.description} ${p.variants.map((v) => Object.values(v.options).join(" ")).join(" ")}`;
  const s = Object.fromEntries(STYLES.map((k) => [k, 0])) as Record<Style, number>;
  for (const [k, re] of STYLE_WORDS) {
    const hits = text.match(new RegExp(re.source, "gi"));
    if (hits) s[k] += Math.min(hits.length, 3);
  }
  if (/walnut/i.test(text)) s.classic += 0.5;
  if (/honey/i.test(text)) s.natural += 0.5;
  if (/frosty white/i.test(text)) s.modern += 1;
  const total = STYLES.reduce((a, k) => a + s[k], 0) || 1;
  for (const k of STYLES) s[k] = Math.round((s[k] / total) * 100) / 100;
  return s;
}

export function enrich(p: ApiProduct): Product {
  const t = typeOf(p);
  const variants: Variant[] = p.variants.map((v) => ({
    ...v,
    sizeLabel: sizeLabelOf(v),
    finishLabel: finishLabelOf(v),
    footprint: footprintOf(p, v, t),
    pctOff: pctOff(v.price, v.mrp),
    status: variantStatus(p, v),
  }));
  const cheapest = variants.reduce((a, b) => (b.price < a.price ? b : a), variants[0]);
  const style = styleVector(p);
  const topStyle = STYLES.reduce((a, b) => (style[b] > style[a] ? b : a), STYLES[0]);
  const stockDepth = variants.reduce((a, v) => a + v.available, 0);
  return {
    ...p,
    variants,
    type: t.key,
    typeLabel: t.label,
    seats: t.seats ?? null,
    style,
    topStyle,
    from: cheapest?.price ?? 0,
    fromMrp: cheapest?.mrp ?? 0,
    maxPctOff: Math.max(0, ...variants.map((v) => v.pctOff)),
    ready: variants.some((v) => v.available > 0),
    bestseller: p.tags.includes("bestseller"),
    woods: [...new Set(variants.map((v) => v.options.wood).filter(Boolean))],
    popularity: (p.tags.includes("bestseller") ? 1000 : 0) + Math.min(stockDepth, 50),
  };
}

/** Default variant: `?v=SKU` if valid, else the first ready one, else the first. */
export function pickVariant(p: Product, sku?: string | null): Variant {
  return p.variants.find((v) => v.sku === sku) ?? p.variants.find((v) => v.status === "ready") ?? p.variants[0];
}

export const leadText = (p: Pick<Product, "lead_days">) => `Made to order in about ${p.lead_days} days`;

/** Product pages prerendered at build time; every other product renders on demand and is then cached (ISR). */
export const PRERENDER_PRODUCT_COUNT = 12;

/** The slugs worth prerendering: bestsellers and deepest stock first (the same order as the "popular" sort), ties by slug so builds are repeatable. */
export function prerenderSlugs(products: Pick<Product, "slug" | "popularity">[], count = PRERENDER_PRODUCT_COUNT): string[] {
  return [...products]
    .sort((a, b) => b.popularity - a.popularity || a.slug.localeCompare(b.slug))
    .slice(0, count)
    .map((p) => p.slug);
}
