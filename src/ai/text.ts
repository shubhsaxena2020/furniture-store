/** Text normalisation for search: Hindi/Hinglish synonyms, light stemming and typo tolerance. */

/** Phrase-level rewrites, applied before tokenising (longest first). */
const PHRASES: [RegExp, string][] = [
  [/sofa\s*(cum|come|kum)\s*bed/g, "sofacumbed"],
  [/l\s*-?\s*shape(d)?/g, "lshape"],
  [/four\s*-?\s*poster/g, "fourposter"],
  [/memory\s*foam/g, "memoryfoam"],
  [/pocket\s*spring/g, "pocketspring"],
  [/(\d)\s*-?\s*seat(er|ers|s)?/g, "$1seater"],
  [/(\d)\s*-?\s*door(s)?/g, "$1door"],
  [/tv\s*(unit|stand|cabinet)/g, "tvunit"],
  [/study\s*(table|desk)/g, "studytable"],
  [/coffee\s*table|centre\s*table|center\s*table/g, "coffeetable"],
  [/side\s*table|end\s*table/g, "sidetable"],
  [/shoe\s*(rack|stand|cabinet)/g, "shoerack"],
  [/dining\s*(set|table)/g, "dining"],
  [/pooja\s*(mandir|ghar|unit)?|puja\s*(mandir|ghar|unit)?|mandir|temple/g, "mandir"],
  [/book\s*(shelf|case|rack)/g, "bookshelf"],
  [/office\s*chair|computer\s*chair|desk\s*chair/g, "officechair"],
  [/gaming\s*chair/g, "gaming officechair"],
  [/bed\s*side|night\s*stand/g, "bedside"],
  [/made\s*to\s*order|custom(ised|ized|ize|ise)?|bespoke|apne\s*naap/g, "custom"],
  [/ready\s*to\s*(ship|deliver)|in\s*stock|available\s*now/g, "readyship"],
];

/** Word-level synonyms → canonical catalogue words. */
const SYNONYMS: Record<string, string> = {
  almirah: "wardrobe", almira: "wardrobe", almari: "wardrobe", alamari: "wardrobe", alamira: "wardrobe", cupboard: "wardrobe", closet: "wardrobe", wardrobes: "wardrobe", alamaari: "wardrobe",
  palang: "bed", palangh: "bed", khat: "bed", charpai: "bed", diwan: "bed", deewan: "bed", takht: "bed", cot: "bed", beds: "bed",
  gadda: "mattress", gadde: "mattress", matress: "mattress", mattresses: "mattress", mattres: "mattress",
  kursi: "chair", chairs: "chair",
  mez: "table", mej: "table", tables: "table", desk: "table",
  couch: "sofa", settee: "sofa", sofas: "sofa", sofaset: "sofa",
  loveseat: "2seater", recliners: "recliner",
  sheesham: "sheesham", shisham: "sheesham", rosewood: "sheesham", sisam: "sheesham",
  aam: "mango", mango: "mango",
  akhrot: "walnut", dark: "walnut", brown: "walnut",
  shahad: "honey", light: "honey", natural: "honey",
  safed: "white", white: "white", frosty: "white",
  kala: "black", kaala: "black", neela: "navy", blue: "navy", hara: "olive", green: "olive", peela: "mustard", yellow: "mustard",
  rajai: "quilt", razai: "quilt", quilts: "quilt", chadar: "dohar", gaddi: "cushion", cushions: "cushion", takiya: "cushion",
  darpan: "mirror", aaina: "mirror", aina: "mirror",
  durrie: "rug", dari: "rug", carpet: "rug", rugs: "rug",
  lamp: "lamp", lamps: "lamp", batti: "lamp",
  sliding: "sliding", slider: "sliding",
  storage: "storage", hydraulic: "hydraulic",
  marble: "marble", bench: "bench", folding: "folding", foldable: "folding",
  kids: "kids", children: "kids", child: "kids", bachcha: "kids", bacchon: "kids", single: "single",
  double: "queen", queen: "queen", king: "king", "kingsize": "king",
  velvet: "velvet", linen: "linen", leather: "leatherette", leatherette: "leatherette", rexine: "leatherette", chenille: "chenille",
  cane: "cane", rattan: "rattan", bamboo: "bamboo", jute: "jute",
  wooden: "wood", lakdi: "wood", lakdi_ka: "wood",
  ergonomic: "ergo", mesh: "mesh",
};

const STOP = new Set(["a", "an", "the", "for", "of", "in", "with", "and", "or", "to", "my", "me", "ka", "ki", "ke", "wala", "wali", "wale", "chahiye", "dikhao", "show", "want", "need", "buy", "best", "good", "new", "price", "rate", "online", "kanpur", "furniture", "under", "below", "upto", "up", "than", "less", "above", "over", "rs", "inr", "₹", "size", "set", "piece", "pcs"]);

export function normalize(q: string): string {
  let s = q.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "");
  s = s.replace(/[“”"'`]/g, " ").replace(/[^a-z0-9₹\s+.-]/g, " ");
  for (const [re, rep] of PHRASES) s = s.replace(re, rep);
  return s.replace(/\s+/g, " ").trim();
}

function stem(t: string): string {
  if (t.length > 4 && t.endsWith("es") && !t.endsWith("ses")) return t.slice(0, -2);
  if (t.length > 3 && t.endsWith("s") && !t.endsWith("ss")) return t.slice(0, -1);
  return t;
}

export function tokens(q: string): string[] {
  return normalize(q)
    .split(/[\s+.-]+/)
    .filter((t) => t && !STOP.has(t))
    .map((t) => SYNONYMS[t] ?? SYNONYMS[stem(t)] ?? stem(t));
}

/** Optimal-string-alignment distance (Damerau-Levenshtein with adjacent transpositions), capped. */
export function editDistance(a: string, b: string, max = 3): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    let rowMin = Infinity;
    for (let j = 1; j <= b.length; j++) {
      const c = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + c);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      rowMin = Math.min(rowMin, d[i][j]);
    }
    if (rowMin > max) return max + 1;
  }
  return d[a.length][b.length];
}

/** Snaps a token to the closest vocabulary word if it is a likely typo (1 edit for ≤ 5 letters, 2 above). */
export function correct(t: string, vocab: Set<string>): string {
  if (vocab.has(t) || /^\d/.test(t) || t.length < 4) return t;
  const max = t.length <= 5 ? 1 : 2;
  let best = t;
  let bestD = max + 1;
  for (const v of vocab) {
    if (Math.abs(v.length - t.length) > max) continue;
    const dd = editDistance(t, v, max);
    if (dd < bestD || (dd === bestD && v < best)) {
      bestD = dd;
      best = v;
    }
  }
  return bestD <= max ? best : t;
}
