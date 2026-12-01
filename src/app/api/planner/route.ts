import { z } from "zod";
import { getCatalog } from "@/lib/catalog";
import { plan, PLANNER_ENGINE, type Placed } from "@/ai/planner";
import { STYLES } from "@/lib/catalog-model";
import { productSvg } from "@/art/product-art";

const Body = z.object({
  room: z.enum(["bedroom", "living", "dining", "study", "kids"]),
  lengthFt: z.number().min(5).max(40),
  widthFt: z.number().min(5).max(40),
  style: z.enum(STYLES).nullable().optional(),
  budget: z.number().int().min(100_000).max(100_000_000),
});

const f = (n: number) => (Math.round(n * 10) / 10).toString();

/** Top-view floor plan: 1 ft grid, keep-clear zones dashed, each piece drawn from its own plan view. */
function floorPlan(W: number, L: number, items: Placed[]): { svg: string; viewBox: string } {
  const grid: string[] = [];
  for (let x = 12; x < W; x += 12) grid.push(`M${x} 0V${L}`);
  for (let y = 12; y < L; y += 12) grid.push(`M0 ${y}H${W}`);
  const parts: string[] = [
    `<rect x="0" y="0" width="${W}" height="${L}" fill="#F7F8F4"/>`,
    `<path d="${grid.join("")}" stroke="#22407A" stroke-opacity=".08" stroke-width=".6" fill="none"/>`,
  ];
  for (const it of items) {
    if (it.onTop && it.need === "mattress") continue;
    if (!it.onTop) parts.push(`<rect x="${f(it.keep.x)}" y="${f(it.keep.y)}" width="${f(it.keep.w)}" height="${f(it.keep.h)}" fill="#22407A" fill-opacity=".05" stroke="#22407A" stroke-opacity=".35" stroke-dasharray="3 3" stroke-width=".7"/>`);
  }
  for (const it of items) {
    if (it.need === "mattress") continue;
    if (it.need === "bedside") {
      // two separate tables, one each side of the bed
      for (const x of [it.rect.x, it.rect.x + it.rect.w - 18]) parts.push(`<rect x="${f(x)}" y="${f(it.rect.y)}" width="18" height="${f(it.rect.h)}" rx="1.5" fill="#B07A43" stroke="#26324A" stroke-width=".8"/>`);
      continue;
    }
    const fp = it.variant.footprint!;
    const w0 = it.need === "bedside" ? it.rect.w : fp.w;
    const d0 = it.need === "bedside" ? it.rect.h : fp.d;
    const a = productSvg(it.product, it.variant, { view: "plan", tight: true });
    const angle = it.need === "bedside" || it.need === "table" || it.need === "chair" ? 0 : { 0: 0, 180: 180, 270: -90, 90: 90 }[it.rot];
    const cx = it.rect.x + it.rect.w / 2;
    const cy = it.rect.y + it.rect.h / 2;
    const [rw, rh] = it.need === "table" || it.need === "chair" ? [it.rect.w, it.rect.h] : [w0, d0];
    parts.push(`<g transform="translate(${f(cx)} ${f(cy)}) rotate(${angle})"><svg x="${f(-rw / 2)}" y="${f(-rh / 2)}" width="${f(rw)}" height="${f(rh)}" viewBox="${a.viewBox}" preserveAspectRatio="none">${a.svg}</svg></g>`);
    parts.push(`<text x="${f(cx)}" y="${f(cy)}" font-size="${f(Math.max(5, Math.min(W, L) / 34))}" text-anchor="middle" dominant-baseline="middle" fill="#23262B" stroke="#F7F8F4" stroke-width="2.4" paint-order="stroke">${it.label}</text>`);
  }
  parts.push(`<rect x="0" y="0" width="${W}" height="${L}" fill="none" stroke="#23262B" stroke-width="3"/>`);
  const fs = Math.max(6, Math.min(W, L) / 26);
  parts.push(`<text x="${W / 2}" y="${-fs * 0.7}" font-size="${f(fs)}" text-anchor="middle" fill="#22407A">${f(W / 12)} ft</text>`);
  parts.push(`<text x="${W + fs * 0.6}" y="${L / 2}" font-size="${f(fs)}" fill="#22407A" dominant-baseline="middle">${f(L / 12)} ft</text>`);
  return { svg: parts.join(""), viewBox: `${f(-fs)} ${f(-fs * 2)} ${f(W + fs * 5)} ${f(L + fs * 3)}` };
}

export async function POST(req: Request) {
  const p = Body.safeParse(await req.json().catch(() => ({})));
  if (!p.success) return Response.json({ error: { message: "Enter the room size in feet (5–40) and a budget." } }, { status: 422 });
  const { products } = await getCatalog();
  const r = plan(products, p.data);
  return Response.json({
    engine: PLANNER_ENGINE,
    notes: r.notes,
    sets: r.sets.map((s) => ({
      total: s.total,
      floorUse: s.floorUse,
      reasons: s.reasons,
      plan: floorPlan(r.room.w, r.room.l, s.items),
      items: s.items.map((it) => ({
        need: it.need,
        label: it.label,
        slug: it.product.slug,
        name: it.product.name,
        sku: it.variant.sku,
        variant: it.variant.name,
        price: it.variant.price,
        status: it.variant.status,
        size: it.variant.footprint ? `${it.variant.footprint.w} × ${it.variant.footprint.d} in${it.variant.footprint.approx ? " (approx.)" : ""}` : "",
        art: (({ svg, viewBox }) => ({ svg, viewBox }))(productSvg(it.product, it.variant, { aspect: 4 / 3 })),
      })),
    })),
  });
}
