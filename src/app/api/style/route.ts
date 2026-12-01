import { z } from "zod";
import { getCatalog } from "@/lib/catalog";
import { picksFor, profileFrom, STYLE_ENGINE, topStyles } from "@/ai/style";
import { pickVariant } from "@/lib/catalog-model";
import { productSvg } from "@/art/product-art";
import { CATEGORY_META } from "@/lib/site";

const Body = z.object({ answers: z.record(z.string().max(20), z.string().max(20)) });

export async function POST(req: Request) {
  const p = Body.safeParse(await req.json().catch(() => ({})));
  if (!p.success) return Response.json({ error: { message: "Answer the questions first." } }, { status: 422 });
  const { products } = await getCatalog();
  const profile = profileFrom(p.data.answers);
  const picks = picksFor(profile, products, 2);
  return Response.json({
    engine: STYLE_ENGINE,
    styles: topStyles(profile),
    picks: picks.map((g) => ({
      category: CATEGORY_META[g.category]?.title ?? g.category,
      slug: g.category,
      products: g.products.map((x) => {
        const v = pickVariant(x);
        const a = productSvg(x, v, { aspect: 4 / 3 });
        return { slug: x.slug, name: x.name, from: x.from, typeLabel: x.typeLabel, art: { svg: a.svg, viewBox: a.viewBox } };
      }),
    })),
  });
}
