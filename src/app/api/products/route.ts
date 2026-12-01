import { getCatalog } from "@/lib/catalog";
import { productSvg } from "@/art/product-art";
import { pickVariant } from "@/lib/catalog-model";

/** Product summaries for the wishlist and compare pages (by slug, max 60). */
export async function GET(req: Request) {
  const slugs = (new URL(req.url).searchParams.get("slugs") ?? "").split(",").filter((s) => /^[a-z0-9-]{2,80}$/.test(s)).slice(0, 60);
  const cat = await getCatalog();
  const data = slugs
    .map((s) => cat.bySlug.get(s))
    .filter((p) => !!p)
    .map((p) => {
      const v = pickVariant(p);
      const a = productSvg(p, v, { aspect: 4 / 3 });
      return {
        slug: p.slug,
        name: p.name,
        category: p.category,
        typeLabel: p.typeLabel,
        from: p.from,
        fromMrp: p.fromMrp,
        ready: p.ready,
        kind: p.kind,
        lead_days: p.lead_days,
        warranty_months: p.warranty_months,
        gst_rate: p.gst_rate,
        sku: v.sku,
        variants: p.variants.map((x) => ({ sku: x.sku, name: x.name, price: x.price, status: x.status, footprint: x.footprint, finish: x.finishLabel, size: x.sizeLabel })),
        woods: p.woods,
        specs: p.specs,
        art: { svg: a.svg, viewBox: a.viewBox },
      };
    });
  return Response.json({ data }, { headers: { "cache-control": "public, max-age=60, s-maxage=300" } });
}
