import { getArtParams, getProduct } from "@/lib/catalog";
import { productSvg } from "@/art/product-art";

// Static: every drawing is built from the catalogue snapshot at build time, so live traffic never
// reaches the back office through this route. A product added after the deploy renders once on first
// request and is then cached until the next deploy.
export const dynamic = "force-static";
export const revalidate = false;
export const generateStaticParams = getArtParams;

/** A product drawing as a cacheable SVG file (cards and tiles use <img>, keeping the page DOM small). */
export async function GET(_: Request, { params }: { params: Promise<{ slug: string; sku: string }> }) {
  const { slug, sku } = await params;
  const p = await getProduct(slug);
  const v = p?.variants.find((x) => x.sku === sku);
  if (!p || !v) return new Response("Not found", { status: 404 });
  const a = productSvg(p, v, { aspect: 4 / 3 });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${a.viewBox}" width="800" height="600">${a.svg}</svg>`;
  return new Response(svg, { headers: { "content-type": "image/svg+xml; charset=utf-8", "cache-control": "public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400", "x-content-type-options": "nosniff" } });
}
