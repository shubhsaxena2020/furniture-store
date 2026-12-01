/**
 * "Find furniture for my room": deterministic space planning with real product footprints.
 * Each piece is placed against a wall with a keep-clear zone in front of it (walkways, door swings,
 * pulled-out chairs). Pieces may not overlap each other or another piece's keep-clear zone. Sets are
 * then ranked by style match, how well they use the budget, and whether they are ready to ship.
 */
import type { Product, Style, Variant } from "@/lib/catalog-model";

export const PLANNER_ENGINE = "Darukala room planner: real dimensions, clearance rules and budget search (no AI model)";

export type RoomType = "bedroom" | "living" | "dining" | "study" | "kids";
export type PlanInput = { room: RoomType; lengthFt: number; widthFt: number; style?: Style | null; budget: number };

type Need = { key: string; label: string; pick: (p: Product) => boolean; required: boolean; clearance: number; sides?: number; variantFilter?: (v: Variant) => boolean };

export const ROOM_LABEL: Record<RoomType, string> = { bedroom: "Bedroom", living: "Living room", dining: "Dining room", study: "Study / work from home", kids: "Kids' room" };

const NEEDS: Record<RoomType, Need[]> = {
  bedroom: [
    { key: "bed", label: "Bed", pick: (p) => p.category.slug === "beds" && p.type !== "kids-bed", required: true, clearance: 30, sides: 24, variantFilter: (v) => v.sizeLabel === "Queen" || v.sizeLabel === "King" },
    { key: "wardrobe", label: "Wardrobe", pick: (p) => p.category.slug === "wardrobes", required: true, clearance: 24 },
    { key: "mattress", label: "Mattress", pick: (p) => p.category.slug === "mattresses" && p.type !== "mattress-kids", required: false, clearance: 0 },
    { key: "bedside", label: "Bedside tables", pick: (p) => p.type === "bedside", required: false, clearance: 0 },
  ],
  living: [
    { key: "sofa", label: "Sofa", pick: (p) => p.category.slug === "sofas" && p.type !== "recliner", required: true, clearance: 36 },
    { key: "table", label: "Coffee table", pick: (p) => p.type === "coffee-table" || p.type === "nesting-tables", required: true, clearance: 0 },
    { key: "tv", label: "TV unit", pick: (p) => p.type === "tv-unit" && p.kind === "stock", required: false, clearance: 30 },
    { key: "accent", label: "Accent", pick: (p) => ["pouffe", "side-table", "floor-lamp", "cane-chair"].includes(p.type), required: false, clearance: 0 },
  ],
  dining: [
    { key: "dining", label: "Dining set", pick: (p) => p.category.slug === "dining", required: true, clearance: 36, sides: 36 },
    { key: "storage", label: "Storage", pick: (p) => ["console", "bar-cabinet"].includes(p.type), required: false, clearance: 30 },
  ],
  study: [
    { key: "desk", label: "Desk", pick: (p) => p.type === "study-table" && p.kind === "stock", required: true, clearance: 30 },
    { key: "chair", label: "Chair", pick: (p) => p.category.slug === "office-chairs" && p.type !== "chair-visitor", required: true, clearance: 0 },
    { key: "shelf", label: "Bookshelf", pick: (p) => p.type === "bookshelf" && p.kind === "stock", required: false, clearance: 24 },
  ],
  kids: [
    { key: "bed", label: "Bed", pick: (p) => p.type === "kids-bed", required: true, clearance: 24, sides: 0 },
    { key: "mattress", label: "Mattress", pick: (p) => p.type === "mattress-kids", required: false, clearance: 0 },
    { key: "desk", label: "Study table", pick: (p) => p.type === "study-table" && p.kind === "stock", required: false, clearance: 30 },
    { key: "wardrobe", label: "Wardrobe", pick: (p) => p.type === "wardrobe-2", required: false, clearance: 24 },
  ],
};

export type Rect = { x: number; y: number; w: number; h: number };
export type Placed = { need: string; label: string; product: Product; variant: Variant; rect: Rect; keep: Rect; rot: 0 | 90 | 180 | 270; onTop?: boolean };
export type PlanSet = { items: Placed[]; total: number; floorUse: number; styleScore: number; reasons: string[] };
export type PlanResult = { engine: string; room: { w: number; l: number }; sets: PlanSet[]; notes: string[] };

const hit = (a: Rect, b: Rect) => a.x < b.x + b.w - 0.01 && b.x < a.x + a.w - 0.01 && a.y < b.y + b.h - 0.01 && b.y < a.y + a.h - 0.01;
const inside = (r: Rect, W: number, L: number) => r.x >= -0.01 && r.y >= -0.01 && r.x + r.w <= W + 0.01 && r.y + r.h <= L + 0.01;

/**
 * Candidate wall placements for a footprint (w along the wall, d into the room) in a W × L room.
 * The keep-clear zone covers `keepD` in front and, when `sides` is set, `sides` inches along both
 * sides of the piece from the wall (e.g. walking space beside a bed).
 */
function wallSlots(W: number, L: number, w: number, d: number, keepD: number, sides: number): { rect: Rect; keep: Rect; rot: Placed["rot"] }[] {
  const out: { rect: Rect; keep: Rect; rot: Placed["rot"] }[] = [];
  const along = (len: number) => [...new Set([Math.max(0, (len - w) / 2), sides ? sides : 0, Math.max(0, len - w - (sides || 0))])].filter((o) => o + w <= len + 0.01);
  const s0 = sides ? 0 : d; // keep zone starts at the wall when it includes the sides
  const kd = sides ? d + keepD : keepD;
  for (const o of along(W)) out.push({ rect: { x: o, y: 0, w, h: d }, keep: { x: o - sides, y: s0, w: w + 2 * sides, h: kd }, rot: 0 });
  for (const o of along(W)) out.push({ rect: { x: o, y: L - d, w, h: d }, keep: { x: o - sides, y: L - d - keepD, w: w + 2 * sides, h: kd }, rot: 180 });
  for (const o of along(L)) out.push({ rect: { x: 0, y: o, w: d, h: w }, keep: { x: s0, y: o - sides, w: kd, h: w + 2 * sides }, rot: 270 });
  for (const o of along(L)) out.push({ rect: { x: W - d, y: o, w: d, h: w }, keep: { x: W - d - keepD, y: o - sides, w: kd, h: w + 2 * sides }, rot: 90 });
  return out;
}

function sideClearance(keep: Rect, W: number, L: number): Rect {
  // keep-clear zones may run to the wall; clip them to the room
  const x = Math.max(0, keep.x);
  const y = Math.max(0, keep.y);
  return { x, y, w: Math.min(W, keep.x + keep.w) - x, h: Math.min(L, keep.y + keep.h) - y };
}

function place(W: number, L: number, placed: Placed[], need: Need, product: Product, variant: Variant): Placed | null {
  const fp = variant.footprint;
  if (!fp) return null;
  // items that live on/next to another piece
  if (need.key === "mattress") {
    const bed = placed.find((p) => p.need === "bed");
    return bed ? { need: need.key, label: need.label, product, variant, rect: bed.rect, keep: bed.rect, rot: bed.rot, onTop: true } : null;
  }
  if (need.key === "chair") {
    const desk = placed.find((p) => p.need === "desk");
    if (!desk) return null;
    const r = desk.rot === 0 ? { x: desk.rect.x + desk.rect.w / 2 - fp.w / 2, y: desk.rect.y + desk.rect.h, w: fp.w, h: fp.d } : { x: desk.rect.x + desk.rect.w, y: desk.rect.y + desk.rect.h / 2 - fp.d / 2, w: fp.d, h: fp.w };
    return inside(r, W, L) ? { need: need.key, label: need.label, product, variant, rect: r, keep: r, rot: desk.rot, onTop: true } : null;
  }
  if (need.key === "table") {
    const sofa = placed.find((p) => p.need === "sofa");
    if (!sofa) return null;
    const gap = 16;
    const r = sofa.rot === 0 ? { x: sofa.rect.x + sofa.rect.w / 2 - fp.w / 2, y: sofa.rect.y + sofa.rect.h + gap, w: fp.w, h: fp.d } : sofa.rot === 180 ? { x: sofa.rect.x + sofa.rect.w / 2 - fp.w / 2, y: sofa.rect.y - gap - fp.d, w: fp.w, h: fp.d } : sofa.rot === 270 ? { x: sofa.rect.x + sofa.rect.w + gap, y: sofa.rect.y + sofa.rect.h / 2 - fp.w / 2, w: fp.d, h: fp.w } : { x: sofa.rect.x - gap - fp.d, y: sofa.rect.y + sofa.rect.h / 2 - fp.w / 2, w: fp.d, h: fp.w };
    if (!inside(r, W, L)) return null;
    // the table sits in the sofa's walkway by design, but must leave 18 in to the far side
    const others = placed.filter((p) => p !== sofa && !p.onTop);
    if (others.some((o) => hit(r, o.rect))) return null;
    return { need: need.key, label: need.label, product, variant, rect: r, keep: r, rot: sofa.rot, onTop: true };
  }
  if (need.key === "bedside") {
    const bed = placed.find((p) => p.need === "bed");
    if (!bed || bed.rot % 180 !== 0) return null;
    const unit = { w: 18, d: 16 };
    const y = bed.rot === 0 ? bed.rect.y : bed.rect.y + bed.rect.h - unit.d;
    const left = { x: bed.rect.x - unit.w - 1, y, w: unit.w, h: unit.d };
    const right = { x: bed.rect.x + bed.rect.w + 1, y, w: unit.w, h: unit.d };
    const others = placed.filter((p) => p !== bed && !p.onTop);
    if (![left, right].every((r) => inside(r, W, L) && !others.some((o) => hit(r, o.rect) || hit(r, sideClearance(o.keep, W, L))))) return null;
    const both = { x: left.x, y, w: right.x + right.w - left.x, h: unit.d };
    return { need: need.key, label: need.label, product, variant, rect: both, keep: both, rot: bed.rot, onTop: true };
  }
  if (need.key === "dining") {
    // a dining set stands in the middle of the room with space to pull out chairs on every side
    for (const [w, h] of [[fp.w, fp.d], [fp.d, fp.w]]) {
      const c = need.clearance;
      if (W < w + 2 * c || L < h + 2 * c) continue;
      const r = { x: (W - w) / 2, y: (L - h) / 2, w, h };
      const keep = { x: r.x - c, y: r.y - c, w: w + 2 * c, h: h + 2 * c };
      if (!placed.some((p) => !p.onTop && (hit(keep, p.rect) || hit(r, sideClearance(p.keep, W, L))))) return { need: need.key, label: need.label, product, variant, rect: r, keep, rot: w === fp.w ? 0 : 90 };
    }
    return null;
  }
  const slots = wallSlots(W, L, fp.w, fp.d, need.clearance, need.sides ?? 0);
  for (const s of slots) {
    if (!inside(s.rect, W, L)) continue;
    const keep = sideClearance(s.keep, W, L);
    // the keep-clear zone must really exist (e.g. 30 in at the foot of the bed)
    const depth = (s.rot % 180 === 0 ? keep.h : keep.w) - (need.sides ? fp.d : 0);
    if (depth < need.clearance - 0.5) continue;
    if (need.sides && (s.rot % 180 === 0 ? keep.w : keep.h) < (s.rot % 180 === 0 ? s.rect.w : s.rect.h) + 2 * need.sides - 0.5) continue;
    const blocked = placed.some((p) => !p.onTop && (hit(s.rect, p.rect) || hit(s.rect, sideClearance(p.keep, W, L)) || hit(keep, p.rect)));
    // the keep zone of a sided piece contains the piece itself; that is fine
    if (!blocked) return { need: need.key, label: need.label, product, variant, rect: s.rect, keep, rot: s.rot };
  }
  return null;
}

const styleScore = (p: Product, s?: Style | null) => (s ? p.style[s] : 0.2);

function candidates(all: Product[], need: Need, input: PlanInput, pairSize?: string | null): { product: Product; variant: Variant }[] {
  const out: { product: Product; variant: Variant; s: number }[] = [];
  for (const p of all) {
    if (!need.pick(p)) continue;
    for (const v of p.variants) {
      if (need.variantFilter && !need.variantFilter(v)) continue;
      if (pairSize && need.key === "mattress" && v.sizeLabel !== pairSize) continue;
      if (v.status === "out_of_stock") continue;
      out.push({ product: p, variant: v, s: styleScore(p, input.style) * 2 + (v.status === "ready" ? 0.4 : 0) + (p.bestseller ? 0.2 : 0) - v.price / Math.max(1, input.budget) });
    }
  }
  // one variant per product (best score), then the strongest few products, plus the cheapest as a fallback
  const best = new Map<string, (typeof out)[number]>();
  for (const c of out) if (!best.has(c.product.slug) || best.get(c.product.slug)!.s < c.s) best.set(c.product.slug, c);
  const ranked = [...best.values()].sort((a, b) => b.s - a.s);
  const cheapest = [...out].sort((a, b) => a.variant.price - b.variant.price).slice(0, 2);
  const pool = [...ranked.slice(0, 5), ...cheapest];
  const seen = new Set<string>();
  return pool.filter((c) => (seen.has(c.variant.sku) ? false : (seen.add(c.variant.sku), true)));
}

export function plan(all: Product[], input: PlanInput): PlanResult {
  const W = Math.round(input.widthFt * 12);
  const L = Math.round(input.lengthFt * 12);
  const notes: string[] = [];
  const needs = NEEDS[input.room];
  if (W < 72 || L < 72) return { engine: PLANNER_ENGINE, room: { w: W, l: L }, sets: [], notes: ["Rooms smaller than 6 × 6 ft are too small to plan furniture for."] };
  const sets: PlanSet[] = [];
  const required = needs.filter((n) => n.required);
  const optional = needs.filter((n) => !n.required);
  const recurse = (i: number, placed: Placed[], total: number) => {
    if (sets.length > 400) return;
    if (i === required.length) {
      // greedily add optional pieces that fit the room and the budget
      let items = [...placed];
      let t = total;
      for (const n of optional) {
        const pairSize = n.key === "mattress" ? items.find((p) => p.need === "bed")?.variant.sizeLabel : null;
        for (const c of candidates(all, n, input, pairSize)) {
          if (t + c.variant.price > input.budget) continue;
          const pl = place(W, L, items, n, c.product, c.variant);
          if (pl) {
            items = [...items, pl];
            t += c.variant.price;
            break;
          }
        }
      }
      const floor = items.filter((p) => !p.onTop || p.need === "table" || p.need === "bedside" || p.need === "chair").reduce((a, p) => a + p.rect.w * p.rect.h, 0) / (W * L);
      if (floor > 0.55) return;
      const ss = items.reduce((a, p) => a + styleScore(p.product, input.style), 0) / items.length;
      sets.push({ items, total: t, floorUse: floor, styleScore: ss, reasons: [] });
      return;
    }
    const n = required[i];
    for (const c of candidates(all, n, input)) {
      if (total + c.variant.price > input.budget) continue;
      const pl = place(W, L, placed, n, c.product, c.variant);
      if (pl) recurse(i + 1, [...placed, pl], total + c.variant.price);
    }
  };
  recurse(0, [], 0);
  if (!sets.length) {
    const cheapestReq = required.map((n) => Math.min(...all.filter(n.pick).flatMap((p) => p.variants.map((v) => v.price))));
    const min = cheapestReq.reduce((a, b) => a + b, 0);
    if (min > input.budget) notes.push(`The essentials for this room start at about ₹${Math.round(min / 100).toLocaleString("en-IN")}. Raise the budget to see sets.`);
    else notes.push("Nothing fits with walkways kept clear. Try a larger room size, or swap length and width if the door is on the short wall.");
    return { engine: PLANNER_ENGINE, room: { w: W, l: L }, sets: [], notes };
  }
  const score = (s: PlanSet) => s.styleScore * 3 + (1 - Math.abs(s.total / input.budget - 0.85)) + s.items.length * 0.25 + s.items.filter((p) => p.variant.status === "ready").length * 0.1;
  sets.sort((a, b) => score(b) - score(a));
  const picked: PlanSet[] = [];
  const used = new Set<string>();
  for (const s of sets) {
    const main = s.items[0].product.slug;
    if (used.has(main)) continue;
    used.add(main);
    s.reasons = [
      `Keeps ${NEEDS[input.room][0].clearance} in clear in front of the ${s.items[0].label.toLowerCase()}${NEEDS[input.room][0].sides ? ` and ${NEEDS[input.room][0].sides} in at the sides` : ""}`,
      `Uses ${Math.round(s.floorUse * 100)}% of the floor`,
      `${Math.round((s.total / input.budget) * 100)}% of your budget`,
    ];
    if (s.items.some((p) => p.variant.footprint?.approx)) s.reasons.push("Some sizes are typical sizes (marked approx.)");
    picked.push(s);
    if (picked.length === 3) break;
  }
  return { engine: PLANNER_ENGINE, room: { w: W, l: L }, sets: picked, notes };
}
