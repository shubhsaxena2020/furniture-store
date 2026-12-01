/** Style quiz: six questions add weights over five styles; products are ranked by their style vector. */
import { STYLES, STYLE_LABEL, type Product, type Style } from "@/lib/catalog-model";

export const STYLE_ENGINE = "Darukala style quiz: weighted answers matched to each product's style profile (no AI model)";

export type QuizOption = { id: string; label: string; hint: string; art: { type: string; options: Record<string, string> }; w: Partial<Record<Style, number>> };
export type QuizQuestion = { id: string; q: string; options: QuizOption[] };

export const QUIZ: QuizQuestion[] = [
  {
    id: "home",
    q: "Which of these feels most like home?",
    options: [
      { id: "haveli", label: "My grandparents' haveli", hint: "Carved wood, brass, deep colours", art: { type: "carved-bed", options: { finish: "Walnut PU" } }, w: { heritage: 3, classic: 1 } },
      { id: "hotel", label: "A calm hotel room", hint: "Clean lines, nothing extra", art: { type: "platform-bed", options: { finish: "Honey PU" } }, w: { modern: 3 } },
      { id: "cafe", label: "A sunny café", hint: "Cane, plants, light wood", art: { type: "cane-chair", options: {} }, w: { natural: 3, cosy: 1 } },
      { id: "nest", label: "A nest of cushions", hint: "Soft fabric everywhere", art: { type: "loveseat", options: { colour: "Mustard", fabric: "Chenille" } }, w: { cosy: 3 } },
    ],
  },
  {
    id: "wood",
    q: "Pick a wood finish.",
    options: [
      { id: "walnut", label: "Dark walnut", hint: "Rich and formal", art: { type: "wardrobe-2", options: { colour: "Walnut", finish: "Walnut PU" } }, w: { classic: 2, heritage: 1 } },
      { id: "honey", label: "Honey sheesham", hint: "Warm and natural", art: { type: "wardrobe-2", options: { colour: "Honey", finish: "Honey PU" } }, w: { natural: 2, heritage: 1 } },
      { id: "white", label: "Frosty white", hint: "Light and airy", art: { type: "wardrobe-2", options: { colour: "Frosty white", finish: "Laminate (code)" } }, w: { modern: 3 } },
    ],
  },
  {
    id: "sofa",
    q: "Your ideal sofa?",
    options: [
      { id: "chester", label: "Buttoned Chesterfield", hint: "Rolled arms, tufted back", art: { type: "chesterfield", options: { colour: "Teal", fabric: "Velvet" } }, w: { classic: 3 } },
      { id: "l", label: "Big L-shape", hint: "Room for the whole family", art: { type: "l-sofa", options: { colour: "Grey", fabric: "Linen look" } }, w: { modern: 2, cosy: 1 } },
      { id: "wooden", label: "Wooden frame", hint: "Cushions on a sheesham frame", art: { type: "wooden-sofa", options: { colour: "Ivory", fabric: "Velvet", finish: "Honey PU" } }, w: { heritage: 2, natural: 1 } },
      { id: "recliner", label: "A recliner", hint: "Feet up after work", art: { type: "recliner", options: { colour: "Rust", fabric: "Leatherette" } }, w: { cosy: 3 } },
    ],
  },
  {
    id: "colour",
    q: "Which colour would you live with?",
    options: [
      { id: "jewel", label: "Teal and mustard", hint: "Jewel tones", art: { type: "cushions", options: {} }, w: { cosy: 2, heritage: 1 } },
      { id: "neutral", label: "Grey and beige", hint: "Quiet neutrals", art: { type: "sofa-3", options: { colour: "Beige", fabric: "Leatherette" } }, w: { modern: 2, classic: 1 } },
      { id: "earth", label: "Olive and rust", hint: "Earthy", art: { type: "sofa-3", options: { colour: "Olive", fabric: "Chenille" } }, w: { natural: 2, cosy: 1 } },
    ],
  },
  {
    id: "storage",
    q: "How do you like to store things?",
    options: [
      { id: "almirah", label: "A proper almirah", hint: "With a locker", art: { type: "almirah", options: { colour: "Honey", finish: "Honey PU" } }, w: { heritage: 3 } },
      { id: "sliding", label: "Sliding doors", hint: "Saves space", art: { type: "sliding-wardrobe", options: { colour: "Frosty white", finish: "Laminate (code)" } }, w: { modern: 3 } },
      { id: "open", label: "Open shelves", hint: "Things on show", art: { type: "bookshelf", options: {} }, w: { natural: 2, cosy: 1 } },
    ],
  },
  {
    id: "weekend",
    q: "A perfect Sunday at home is…",
    options: [
      { id: "guests", label: "Guests for lunch", hint: "Big table, good chairs", art: { type: "dining-6", options: { finish: "Walnut PU" } }, w: { classic: 2, heritage: 1 } },
      { id: "nap", label: "A long nap", hint: "The softest bed", art: { type: "upholstered-bed", options: { finish: "Honey PU" } }, w: { cosy: 3 } },
      { id: "reading", label: "Reading by the window", hint: "A cane chair and a lamp", art: { type: "cane-chair", options: {} }, w: { natural: 3 } },
      { id: "work", label: "Finishing some work", hint: "A tidy desk", art: { type: "chair-mesh", options: { colour: "Black" } }, w: { modern: 3 } },
    ],
  },
];

export function profileFrom(answers: Record<string, string>): Record<Style, number> {
  const s = Object.fromEntries(STYLES.map((k) => [k, 0])) as Record<Style, number>;
  for (const q of QUIZ) {
    const o = q.options.find((x) => x.id === answers[q.id]);
    if (!o) continue;
    for (const [k, v] of Object.entries(o.w)) s[k as Style] += v ?? 0;
  }
  const total = STYLES.reduce((a, k) => a + s[k], 0) || 1;
  for (const k of STYLES) s[k] = Math.round((s[k] / total) * 100) / 100;
  return s;
}

export function topStyles(profile: Record<Style, number>): { style: Style; label: string; share: number }[] {
  return STYLES.map((k) => ({ style: k, label: STYLE_LABEL[k], share: profile[k] }))
    .filter((x) => x.share > 0)
    .sort((a, b) => b.share - a.share);
}

/** Best match per category, ranked by the dot product of the profile and the product's style vector. */
export function picksFor(profile: Record<Style, number>, all: Product[], perCategory = 2): { category: string; products: Product[] }[] {
  const score = (p: Product) => STYLES.reduce((a, k) => a + profile[k] * p.style[k], 0) + (p.bestseller ? 0.03 : 0) + (p.ready ? 0.02 : 0);
  const cats = ["sofas", "beds", "wardrobes", "dining", "decor", "mattresses"];
  return cats.map((c) => ({
    category: c,
    products: all
      .filter((p) => p.category.slug === c)
      .sort((a, b) => score(b) - score(a))
      .slice(0, perCategory),
  }));
}
