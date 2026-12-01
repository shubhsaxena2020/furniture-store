import { describe, expect, it } from "vitest";
import products from "../fixtures/products.json";
import { enrich } from "@/lib/catalog-model";
import { buildIndex, parseQuery, search } from "@/ai/search";
import { correct, editDistance, normalize, tokens } from "@/ai/text";
import { complementary, similar } from "@/ai/related";
import { plan } from "@/ai/planner";
import { picksFor, profileFrom, QUIZ, topStyles } from "@/ai/style";
import type { ApiProduct } from "@/lib/types";

const all = (products as unknown as ApiProduct[]).map(enrich);
const index = buildIndex(all);
const top = (q: string, n = 5) => search(index, q).hits.slice(0, n).map((h) => h.product);

describe("text normalisation", () => {
  it("maps Hindi/Hinglish words to catalogue words", () => {
    expect(tokens("almirah")).toEqual(["wardrobe"]);
    expect(tokens("Alamari")).toEqual(["wardrobe"]);
    expect(tokens("palang")).toEqual(["bed"]);
    expect(tokens("gadda")).toEqual(["mattress"]);
    expect(tokens("sofa cum bed")).toEqual(["sofacumbed"]);
    expect(tokens("3 seater sofa")).toEqual(["3seater", "sofa"]);
    expect(normalize("L-shaped sofa")).toBe("lshape sofa");
  });
  it("edit distance with transpositions and typo correction", () => {
    expect(editDistance("wardorbe", "wardrobe")).toBe(1);
    expect(editDistance("matress", "mattress")).toBe(1);
    expect(editDistance("abc", "xyz123", 2)).toBe(3);
    expect(correct("wardorbe", new Set(["wardrobe", "bed"]))).toBe("wardrobe");
    expect(correct("bed", new Set(["red"]))).toBe("bed");
  });
});

describe("search", () => {
  it("'sofa cum bed' finds the sofa-cum-beds first", () => {
    const r = top("sofa cum bed", 3);
    expect(r.every((p) => p.type === "sofa-cum-bed")).toBe(true);
  });
  it("'almirah' = wardrobe, sheesham almirahs first", () => {
    const r = top("almirah", 8);
    expect(r[0].type).toBe("almirah");
    expect(r.every((p) => p.category.slug === "wardrobes")).toBe(true);
  });
  it("'palang' and 'gadda' work, and typos are corrected", () => {
    expect(top("palang")[0].category.slug).toBe("beds");
    expect(top("gadda")[0].category.slug).toBe("mattresses");
    const r = search(index, "wardorbe");
    expect(r.query.corrections).toEqual([{ from: "wardorbe", to: "wardrobe" }]);
    expect(r.hits[0].product.category.slug).toBe("wardrobes");
  });
  it("parses price, size and finish into filters", () => {
    const q = parseQuery("king bed under 50k in walnut ready to ship");
    expect(q).toMatchObject({ size: "King", max: 5_000_000, finish: "walnut", ready: true });
    expect(parseQuery("sofa between 30000 and 40000")).toMatchObject({ min: 3_000_000, max: 4_000_000 });
    expect(parseQuery("mattress below 1.5 lakh")).toMatchObject({ max: 15_000_000 });
    const hits = search(index, "king bed under 50k walnut").hits;
    expect(hits.length).toBeGreaterThan(0);
    for (const h of hits) {
      expect(h.variant.sizeLabel).toBe("King");
      expect(h.variant.price).toBeLessThanOrEqual(5_000_000);
      expect(h.variant.finishLabel).toMatch(/walnut/i);
    }
  });
  it("relaxes an impossible filter instead of returning nothing", () => {
    const r = search(index, "chesterfield under 5000");
    expect(r.hits.length).toBeGreaterThan(0);
    expect(r.relaxed).toContain("price");
  });
  it("seats and doors", () => {
    expect(top("2 seater sofa").every((p) => p.seats === 2)).toBe(true);
    expect(top("3 door wardrobe", 3).every((p) => /3-door/i.test(p.name))).toBe(true);
  });
});

describe("similar and complementary", () => {
  it("similar products stay in the category and the type comes first", () => {
    const p = all.find((x) => x.code === "SF-002")!;
    const s = similar(p, all, 6);
    expect(s.every((x) => x.category.slug === "sofas")).toBe(true);
    expect(s[0].type).toBe("l-sofa");
    expect(s.find((x) => x.slug === p.slug)).toBeUndefined();
  });
  it("a King bed is paired with King mattresses", () => {
    const bed = all.find((x) => x.code === "BD-001")!;
    const king = bed.variants.find((v) => v.sizeLabel === "King")!;
    const c = complementary(bed, all, king);
    const mats = c.filter((x) => x.product.category.slug === "mattresses");
    expect(mats.length).toBeGreaterThan(0);
    expect(mats.every((m) => m.variant.sizeLabel === "King")).toBe(true);
    expect(c.some((x) => x.product.type === "bedside")).toBe(true);
  });
  it("a sofa gets a coffee table and accessories, never another sofa", () => {
    const c = complementary(all.find((x) => x.code === "SF-001")!, all);
    expect(c.some((x) => x.product.type === "coffee-table" || x.product.type === "nesting-tables")).toBe(true);
    expect(c.every((x) => x.product.category.slug !== "sofas")).toBe(true);
  });
});

describe("room planner", () => {
  it("a 12 × 11 ft bedroom gets a bed and a wardrobe that fit with walkways", () => {
    const r = plan(all, { room: "bedroom", lengthFt: 12, widthFt: 11, budget: 15_000_000, style: "heritage" });
    expect(r.sets.length).toBeGreaterThan(0);
    for (const s of r.sets) {
      expect(s.total).toBeLessThanOrEqual(15_000_000);
      const bed = s.items.find((i) => i.need === "bed")!;
      const wr = s.items.find((i) => i.need === "wardrobe")!;
      expect(bed && wr).toBeTruthy();
      for (const i of s.items) {
        expect(i.rect.x).toBeGreaterThanOrEqual(0);
        expect(i.rect.y).toBeGreaterThanOrEqual(0);
        expect(i.rect.x + i.rect.w).toBeLessThanOrEqual(r.room.w + 0.01);
        expect(i.rect.y + i.rect.h).toBeLessThanOrEqual(r.room.l + 0.01);
      }
      // no two floor pieces overlap
      const floor = s.items.filter((i) => !i.onTop);
      for (let a = 0; a < floor.length; a++)
        for (let b = a + 1; b < floor.length; b++) {
          const A = floor[a].rect, B = floor[b].rect;
          expect(A.x < B.x + B.w && B.x < A.x + A.w && A.y < B.y + B.h && B.y < A.y + A.h).toBe(false);
        }
      const mattress = s.items.find((i) => i.need === "mattress");
      if (mattress) expect(mattress.variant.sizeLabel).toBe(bed.variant.sizeLabel);
    }
  });
  it("a tiny room cannot take a king bed with 24 in on both sides", () => {
    const r = plan(all, { room: "bedroom", lengthFt: 9, widthFt: 9, budget: 50_000_000 });
    for (const s of r.sets) expect(s.items.find((i) => i.need === "bed")!.variant.sizeLabel).toBe("Queen");
  });
  it("explains when the budget is too low", () => {
    const r = plan(all, { room: "bedroom", lengthFt: 12, widthFt: 12, budget: 500_000 });
    expect(r.sets).toHaveLength(0);
    expect(r.notes[0]).toMatch(/start at about/);
  });
  it("living and dining rooms plan too", () => {
    expect(plan(all, { room: "living", lengthFt: 14, widthFt: 12, budget: 20_000_000 }).sets.length).toBeGreaterThan(0);
    const d = plan(all, { room: "dining", lengthFt: 13, widthFt: 10, budget: 20_000_000 });
    expect(d.sets.length).toBeGreaterThan(0);
    expect(plan(all, { room: "dining", lengthFt: 7, widthFt: 7, budget: 20_000_000 }).sets).toHaveLength(0);
  });
});

describe("style quiz", () => {
  it("answers build a normalised profile", () => {
    const p = profileFrom({ home: "haveli", wood: "walnut", sofa: "wooden", colour: "jewel", storage: "almirah", weekend: "guests" });
    expect(topStyles(p)[0].style).toBe("heritage");
    expect(Object.values(p).reduce((a, b) => a + b, 0)).toBeCloseTo(1, 1);
  });
  it("every question has options with weights", () => {
    for (const q of QUIZ) expect(q.options.every((o) => Object.keys(o.w).length > 0)).toBe(true);
  });
  it("picks heritage pieces for a heritage profile", () => {
    const p = profileFrom({ home: "haveli", storage: "almirah", sofa: "wooden" });
    const picks = picksFor(p, all);
    expect(picks.find((x) => x.category === "wardrobes")!.products[0].type).toBe("almirah");
  });
});
