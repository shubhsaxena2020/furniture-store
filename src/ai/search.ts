/**
 * Catalogue search without a paid model: Hindi/Hinglish synonyms, typo correction, query parsing into
 * filters (price, size, finish, seats, doors, ready-to-ship) and field-weighted BM25 ranking.
 */
import type { Product, Variant } from "@/lib/catalog-model";
import { correct, normalize, tokens } from "./text";

export const SEARCH_ENGINE = "Darukala search: synonyms, typo correction and BM25 ranking (no AI model)";

const TYPE_TERMS: Record<string, string> = {
  "sofa-cum-bed": "sofacumbed sofa bed",
  "l-sofa": "lshape sofa corner sectional",
  "sofa-set": "sofa 5seater 3seater",
  "wooden-sofa": "sofa wood 5seater",
  loveseat: "sofa 2seater",
  chesterfield: "sofa 3seater",
  recliner: "recliner sofa 1seater",
  "sofa-3": "sofa 3seater",
  "four-poster-bed": "bed fourposter",
  "storage-bed": "bed storage hydraulic",
  "box-bed": "bed storage box",
  "carved-bed": "bed carved",
  "platform-bed": "bed platform low",
  "upholstered-bed": "bed upholstered cushioned headboard",
  "kids-bed": "bed kids single",
  "panel-bed": "bed",
  "bunk-bed": "bed kids bunk",
  "sliding-wardrobe": "wardrobe sliding",
  "mirror-wardrobe": "wardrobe mirror 3door",
  almirah: "wardrobe almirah sheesham",
  "wardrobe-2": "wardrobe 2door",
  "wardrobe-3": "wardrobe 3door",
  "wardrobe-4": "wardrobe 4door",
  "wardrobe-custom": "wardrobe custom",
  "dining-4": "dining 4seater table chair",
  "dining-6": "dining 6seater table chair",
  "dining-8": "dining 8seater table chair",
  "dining-folding": "dining folding 4seater",
  "dining-marble": "dining marble 6seater",
  "dining-bench": "dining bench 6seater",
  "dining-table": "dining table custom",
  "chair-mesh": "officechair chair ergo mesh",
  "chair-executive": "officechair chair executive boss",
  "chair-gaming": "officechair chair gaming",
  "chair-visitor": "officechair chair visitor",
  "chair-task": "officechair chair task",
  "chair-conference": "officechair chair conference",
  "cane-chair": "chair cane lounge",
  "coffee-table": "coffeetable table",
  "side-table": "sidetable table",
  "study-table": "studytable table",
  workstation: "table officechair workstation desk",
  "tv-unit": "tvunit",
  bedside: "bedside table",
  mandir: "mandir",
  kitchen: "kitchen cabinet",
  "shoe-rack": "shoerack",
  bookshelf: "bookshelf shelf",
  "wall-shelf": "shelf",
  rug: "rug",
};

type Doc = { p: Product; tf: Map<string, number>; len: number };

export type SearchIndex = { docs: Doc[]; df: Map<string, number>; avgLen: number; vocab: Set<string> };

function fieldTokens(p: Product): [string[], number][] {
  const opts = p.variants.flatMap((v) => [v.sizeLabel ?? "", v.finishLabel ?? "", ...Object.values(v.options)]).join(" ");
  return [
    [tokens(p.name), 3],
    [tokens(`${p.typeLabel} ${TYPE_TERMS[p.type] ?? ""}`), 3],
    [tokens(`${p.category.name} ${p.category.slug}`), 2],
    [tokens(opts), 1.5],
    [tokens(p.description), 1],
    [tokens(p.specs.map((s) => s.v).join(" ")), 0.5],
    [tokens(`${p.tags.join(" ")} ${p.ready ? "readyship" : ""} ${p.kind !== "stock" ? "custom" : ""}`), 1],
  ];
}

export function buildIndex(products: Product[]): SearchIndex {
  const df = new Map<string, number>();
  const vocab = new Set<string>();
  const docs = products.map((p) => {
    const tf = new Map<string, number>();
    let len = 0;
    for (const [ts, w] of fieldTokens(p)) {
      for (const t of ts) {
        tf.set(t, (tf.get(t) ?? 0) + w);
        len += w;
        vocab.add(t);
      }
    }
    for (const t of tf.keys()) df.set(t, (df.get(t) ?? 0) + 1);
    return { p, tf, len };
  });
  return { docs, df, avgLen: docs.reduce((a, d) => a + d.len, 0) / Math.max(1, docs.length), vocab };
}

export type ParsedQuery = {
  terms: string[];
  min?: number;
  max?: number;
  size?: string;
  finish?: string;
  seats?: number;
  doors?: number;
  ready?: boolean;
  custom?: boolean;
  corrections: { from: string; to: string }[];
};

const num = (s: string, unit?: string) => {
  const n = Number(s.replace(/,/g, ""));
  const u = (unit ?? "").toLowerCase();
  const mult = u === "k" || u === "thousand" ? 1000 : u === "lakh" || u === "lac" || u === "l" ? 100000 : 1;
  return Math.round(n * mult * 100); // paise
};

const FINISHES = ["walnut", "honey", "white", "teal", "navy", "grey", "rust", "beige", "olive", "mustard", "ivory", "black", "velvet", "linen", "leatherette", "chenille", "mango"];

export function parseQuery(raw: string, vocab?: Set<string>): ParsedQuery {
  let s = normalize(raw);
  const out: ParsedQuery = { terms: [], corrections: [] };
  const amt = "(?:₹|rs\\.?|inr)?\\s*([\\d,]+(?:\\.\\d+)?)\\s*(k|thousand|lakh|lac|l)?\\b";
  const between = new RegExp(`(?:between|from)\\s+${amt}\\s*(?:and|to|-)\\s*${amt}`).exec(s) ?? new RegExp(`${amt}\\s*(?:-|to)\\s*${amt}`).exec(s);
  if (between) {
    out.min = num(between[1], between[2] ?? between[4]);
    out.max = num(between[3], between[4]);
    s = s.replace(between[0], " ");
  }
  const under = new RegExp(`(?:under|below|less than|upto|up to|within|max|budget|<)\\s*${amt}`).exec(s);
  if (under) {
    out.max = num(under[1], under[2]);
    s = s.replace(under[0], " ");
  }
  const over = new RegExp(`(?:above|over|more than|min|>)\\s*${amt}`).exec(s);
  if (over) {
    out.min = num(over[1], over[2]);
    s = s.replace(over[0], " ");
  }
  let ts = tokens(s);
  if (vocab) {
    ts = ts.map((t) => {
      const c = correct(t, vocab);
      if (c !== t) out.corrections.push({ from: t, to: c });
      return c;
    });
  }
  for (const t of ts) {
    if (t === "queen" || t === "king" || t === "single") out.size = t[0].toUpperCase() + t.slice(1);
    else if (t === "readyship") out.ready = true;
    else if (t === "custom") out.custom = true;
    else if (/^\dseater$/.test(t)) out.seats = Number(t[0]);
    else if (/^\ddoor$/.test(t)) out.doors = Number(t[0]);
    if (FINISHES.includes(t)) out.finish = t;
  }
  out.terms = ts.filter((t) => !/^\d+$/.test(t));
  return out;
}

export type SearchHit = { product: Product; variant: Variant; score: number; why: string[] };

function variantMatches(v: Variant, q: ParsedQuery) {
  const fin = `${v.finishLabel ?? ""} ${Object.values(v.options).join(" ")}`.toLowerCase().replace("frosty white", "white");
  return (!q.size || v.sizeLabel === q.size) && (!q.finish || fin.includes(q.finish)) && (q.max === undefined || v.price <= q.max) && (q.min === undefined || v.price >= q.min) && (!q.ready || v.status === "ready");
}

export function describe(q: ParsedQuery, fmt: (p: number) => string): string[] {
  const parts: string[] = [];
  if (q.terms.length) parts.push(`“${q.terms.filter((t) => !["readyship", "custom"].includes(t)).join(" ")}”`.replace("“”", "").trim());
  if (q.size) parts.push(`${q.size} size`);
  if (q.finish) parts.push(q.finish);
  if (q.seats) parts.push(`${q.seats} seats`);
  if (q.doors) parts.push(`${q.doors} doors`);
  if (q.min !== undefined && q.max !== undefined) parts.push(`${fmt(q.min)} to ${fmt(q.max)}`);
  else if (q.max !== undefined) parts.push(`up to ${fmt(q.max)}`);
  else if (q.min !== undefined) parts.push(`from ${fmt(q.min)}`);
  if (q.ready) parts.push("ready to ship");
  if (q.custom) parts.push("made to order");
  return parts.filter(Boolean);
}

export function search(index: SearchIndex, raw: string, limit = 48): { query: ParsedQuery; hits: SearchHit[]; relaxed: string[] } {
  const q = parseQuery(raw, index.vocab);
  const N = index.docs.length;
  const k1 = 1.2;
  const b = 0.6;
  const relaxed: string[] = [];
  const scoreDoc = (d: Doc) => {
    let s = 0;
    const why: string[] = [];
    for (const t of new Set(q.terms)) {
      const tf = d.tf.get(t);
      if (!tf) continue;
      const df = index.df.get(t) ?? 0;
      const idf = Math.log(1 + (N - df + 0.5) / (df + 0.5));
      s += idf * ((tf * (k1 + 1)) / (tf + k1 * (1 - b + (b * d.len) / index.avgLen)));
      why.push(t);
    }
    return { s, why };
  };
  const run = (qq: ParsedQuery) => {
    const hits: SearchHit[] = [];
    for (const d of index.docs) {
      const { s, why } = scoreDoc(d);
      if (qq.terms.length && s === 0) continue;
      const p = d.p;
      if (qq.custom && p.kind === "stock") continue;
      if (qq.seats && p.seats !== null && p.seats !== qq.seats && !(qq.seats === 3 && p.type === "sofa-set")) continue;
      if (qq.doors && !new RegExp(`${qq.doors}-door`).test(p.typeLabel + p.name)) continue;
      const v = p.variants.find((x) => variantMatches(x, qq));
      if (!v) continue;
      hits.push({ product: p, variant: v, score: s + (p.bestseller ? 0.3 : 0) + (v.status === "ready" ? 0.2 : 0), why });
    }
    return hits.sort((a, b2) => b2.score - a.score || a.variant.price - b2.variant.price);
  };
  let hits = run(q);
  if (!hits.length && (q.finish || q.size || q.max !== undefined || q.ready)) {
    const loose: ParsedQuery = { ...q };
    for (const k of ["finish", "ready", "size", "max", "min"] as const) {
      if (loose[k] !== undefined) {
        delete loose[k];
        relaxed.push(k === "max" || k === "min" ? "price" : k === "ready" ? "ready to ship" : k);
        hits = run(loose);
        if (hits.length) break;
      }
    }
  }
  return { query: q, hits: hits.slice(0, limit), relaxed };
}
