import { getProduct } from "@/lib/catalog";
import { pickVariant } from "@/lib/catalog-model";
import { productSvg } from "@/art/product-art";
import { formatINR } from "@/lib/money";
import { ogCard, OG_SIZE } from "@/lib/og";

export const alt = "Darukala product drawing";
export const size = OG_SIZE;
export const contentType = "image/png";
export const revalidate = 86400;

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = await getProduct(slug);
  if (!p) return ogCard({ title: "Darukala Furniture", subtitle: "Kanpur" });
  const v = pickVariant(p);
  const a = productSvg(p, v, { aspect: 4 / 3 });
  return ogCard({ title: p.name, subtitle: `${p.typeLabel}${p.woods[0] ? `, ${p.woods[0].replace(/ \(.*\)/, "")}` : ""}`, price: `${p.variants.length > 1 ? "from " : ""}${formatINR(p.from)}`, art: { svg: a.svg, viewBox: a.viewBox } });
}
