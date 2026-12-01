import { getCategoryProducts } from "@/lib/catalog";
import { pickVariant } from "@/lib/catalog-model";
import { productSvg } from "@/art/product-art";
import { formatINR } from "@/lib/money";
import { CATEGORY_META } from "@/lib/site";
import { ogCard, OG_SIZE } from "@/lib/og";

export const alt = "Darukala category";
export const size = OG_SIZE;
export const contentType = "image/png";
export const revalidate = 86400;

export default async function Image({ params }: { params: Promise<{ category: string }> }) {
  const { category } = await params;
  const meta = CATEGORY_META[category];
  const items = await getCategoryProducts(category);
  const rep = items.find((p) => p.bestseller) ?? items[0];
  if (!meta || !rep) return ogCard({ title: "Darukala Furniture", subtitle: "Kanpur" });
  const a = productSvg(rep, pickVariant(rep), { aspect: 4 / 3 });
  return ogCard({ title: meta.title, subtitle: meta.blurb, price: `from ${formatINR(Math.min(...items.map((p) => p.from)))}`, art: { svg: a.svg, viewBox: a.viewBox } });
}
