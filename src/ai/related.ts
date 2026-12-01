/** Similar products (feature similarity) and complementary products (a rule graph with size and price matching). */
import type { Product, Variant } from "@/lib/catalog-model";

export const RELATED_ENGINE = "Darukala recommendations: feature similarity and pairing rules (no AI model)";

const overlap = (a: string[], b: string[]) => (a.length && b.length ? a.filter((x) => b.includes(x)).length / Math.max(a.length, b.length) : 0);
const finishes = (p: Product) => [...new Set(p.variants.map((v) => (v.finishLabel ?? "").toLowerCase()).filter(Boolean))];
const sizes = (p: Product) => [...new Set(p.variants.map((v) => v.sizeLabel ?? "").filter(Boolean))];

export function similarity(a: Product, b: Product): number {
  if (a.category.slug !== b.category.slug) return 0;
  const price = 1 - Math.min(1, Math.abs(Math.log(a.from / Math.max(1, b.from))));
  const style = Object.keys(a.style).reduce((s, k) => s + a.style[k as keyof Product["style"]] * b.style[k as keyof Product["style"]], 0);
  return (a.type === b.type ? 3 : 0) + overlap(a.woods, b.woods) + overlap(finishes(a), finishes(b)) * 0.7 + overlap(sizes(a), sizes(b)) * 0.5 + price * 2 + style * 1.5;
}

export function similar(p: Product, all: Product[], k = 8): Product[] {
  return all
    .filter((x) => x.slug !== p.slug)
    .map((x) => ({ x, s: similarity(p, x) }))
    .filter((r) => r.s > 0)
    .sort((a, b) => b.s - a.s || a.x.from - b.x.from)
    .slice(0, k)
    .map((r) => r.x);
}

type Rule = { match: (p: Product) => boolean; reason: string };

/** What goes with what. Each rule set is ordered by importance. */
function rulesFor(p: Product): Rule[] {
  const t = p.type;
  const c = p.category.slug;
  const byType = (types: string[], reason: string): Rule => ({ match: (x) => types.includes(x.type), reason });
  const byCat = (cat: string, reason: string): Rule => ({ match: (x) => x.category.slug === cat, reason });
  if (c === "beds" || t === "panel-bed" || t === "bunk-bed") return [byCat("mattresses", "A mattress that fits this bed"), byType(["bedside"], "Bedside tables for both sides"), byCat("wardrobes", "Storage for the same room"), byType(["quilt", "dohar"], "Bedding to finish it")];
  if (c === "mattresses") return [byCat("beds", "A bed frame in the same size"), byType(["quilt", "dohar"], "Bedding to finish it"), byType(["bedside"], "Bedside tables")];
  if (c === "sofas") return [byType(["coffee-table", "nesting-tables"], "A table at the right height for the sofa"), byType(["cushions"], "Cushions in a contrast colour"), byType(["rug"], "A rug to anchor the seating"), byType(["tv-unit"], "A TV unit for the opposite wall"), byType(["floor-lamp", "side-table", "pouffe"], "For the corner")];
  if (c === "dining" || t === "dining-table") return [byType(["crockery", "bar-cabinet", "console"], "Storage for the dining room"), byType(["rug"], "A rug under the table"), byType(["table-lamp", "mirror"], "To finish the room")];
  if (c === "wardrobes" || t === "wardrobe-custom") return [byCat("beds", "A bed for the same room"), byType(["mirror", "dressing"], "A mirror to get ready"), byType(["shoe-rack"], "Shoes off the floor"), byType(["bedside"], "Bedside tables")];
  if (c === "office-chairs") return [byType(["study-table", "workstation"], "A desk at the right height"), byType(["bookshelf", "wall-shelf"], "Shelves for the work corner"), byType(["table-lamp"], "Light for the desk")];
  switch (t) {
    case "coffee-table":
    case "nesting-tables":
    case "rug":
    case "cushions":
    case "pouffe":
    case "floor-lamp":
      return [byCat("sofas", "Seating to go with it"), byType(["coffee-table", "rug", "cushions", "tv-unit"].filter((x) => x !== t), "For the same living room")];
    case "study-table":
    case "workstation":
      return [byCat("office-chairs", "A chair for the desk"), byType(["bookshelf", "table-lamp"], "For the work corner")];
    case "tv-unit":
      return [byCat("sofas", "Seating across from it"), byType(["coffee-table", "rug"], "For the same living room")];
    case "quilt":
    case "dohar":
      return [byCat("mattresses", "A mattress for better sleep"), byCat("beds", "A bed to put it on")];
    case "bedside":
      return [byCat("beds", "A bed to go between them"), byType(["table-lamp"], "A lamp on top")];
    default:
      return [byType(["cushions", "rug", "table-lamp", "mirror"], "Accents for the room")];
  }
}

/** Mattress/bed pairing: the variant in the same size as the anchor's selected variant. */
function sizedVariant(anchor: Variant | undefined, x: Product): Variant | undefined {
  if (!anchor?.sizeLabel) return undefined;
  return x.variants.find((v) => v.sizeLabel === anchor.sizeLabel);
}

export type Complement = { product: Product; variant: Variant; reason: string };

export function complementary(p: Product, all: Product[], anchorVariant?: Variant, k = 8): Complement[] {
  const rules = rulesFor(p);
  const out: Complement[] = [];
  const seen = new Set<string>([p.slug]);
  const budget = anchorVariant?.price ?? p.from;
  const pairsBySize = ["beds", "mattresses"].includes(p.category.slug);
  for (const [ri, r] of rules.entries()) {
    const cands = all
      .filter((x) => !seen.has(x.slug) && r.match(x))
      .map((x) => {
        const sizedPair = pairsBySize && ["beds", "mattresses"].includes(x.category.slug);
        const sized = sizedPair ? sizedVariant(anchorVariant, x) : undefined;
        const v = sized ?? x.variants.find((vv) => vv.status === "ready") ?? x.variants[0];
        const ratio = v.price / Math.max(1, budget);
        // prefer pieces that cost a fraction of the anchor (accessories) or a similar tier (furniture)
        const tier = x.category.slug === "decor" ? 1 - Math.min(1, Math.abs(ratio - 0.15) * 3) : 1 - Math.min(1, Math.abs(Math.log(Math.max(ratio, 0.01) / 0.8)));
        const styleFit = Object.keys(p.style).reduce((s, key) => s + p.style[key as keyof Product["style"]] * x.style[key as keyof Product["style"]], 0);
        const sizeOk = sizedPair && anchorVariant?.sizeLabel ? (sized ? 1 : -5) : 0;
        return { x, v, s: tier + styleFit * 1.5 + sizeOk + (v.status === "ready" ? 0.3 : 0) + (x.bestseller ? 0.2 : 0) };
      })
      .filter((c) => c.s > -1)
      .sort((a, b) => b.s - a.s);
    const take = ri === 0 ? 3 : 2;
    for (const c of cands.slice(0, take)) {
      seen.add(c.x.slug);
      const reason = pairsBySize && c.v.sizeLabel && c.v.sizeLabel === anchorVariant?.sizeLabel ? `${r.reason} (${c.v.sizeLabel})` : r.reason;
      out.push({ product: c.x, variant: c.v, reason });
    }
    if (out.length >= k) break;
  }
  return out.slice(0, k);
}
