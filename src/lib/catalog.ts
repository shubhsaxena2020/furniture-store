import "server-only";
import { cache } from "react";
import { enrich, prerenderSlugs, type Product } from "./catalog-model";
import { FmsError, fetchAllProducts, fetchCategories } from "./fms";
import { CATEGORY_META } from "./site";

export type Catalog = { products: Product[]; bySlug: Map<string, Product>; bySku: Map<string, { product: Product; variant: Product["variants"][number] }> };

/** The whole published catalogue, enriched. Cached by the fetch data cache (5 min, tag `catalog`) and per request. */
export const getCatalog = cache(async (): Promise<Catalog> => {
  const products = (await fetchAllProducts()).map(enrich);
  const bySlug = new Map(products.map((p) => [p.slug, p]));
  const bySku = new Map(products.flatMap((p) => p.variants.map((v) => [v.sku, { product: p, variant: v }] as const)));
  return { products, bySlug, bySku };
});

export const getCategories = cache(async () => {
  const cats = await fetchCategories();
  return cats
    .filter((c) => CATEGORY_META[c.slug])
    .sort((a, b) => CATEGORY_META[a.slug].order - CATEGORY_META[b.slug].order)
    .map((c) => ({ ...c, ...CATEGORY_META[c.slug] }));
});

export async function getProduct(slug: string) {
  return (await getCatalog()).bySlug.get(slug) ?? null;
}

export async function getCategoryProducts(slug: string) {
  return (await getCatalog()).products.filter((p) => p.category.slug === slug);
}

/**
 * `generateStaticParams` for /art/p/[slug]/[sku]: every drawing is prerendered from the build-time
 * catalogue snapshot. A page full of product cards loads dozens of these at once; rendered on demand,
 * each request fetched the catalogue on its own and together they exhausted the back office's
 * database connections (4 Dec 2026).
 */
export async function getArtParams(): Promise<{ slug: string; sku: string }[]> {
  try {
    return (await getCatalog()).products.flatMap((p) => p.variants.map((v) => ({ slug: p.slug, sku: v.sku })));
  } catch (e) {
    if (e instanceof FmsError) return [];
    throw e;
  }
}

/**
 * `generateStaticParams` for /p/[slug]: only a small set is prerendered at build time, so a build
 * does not hammer the back office. If the back office cannot be reached the build still succeeds
 * with no prerendered products (every page then renders on demand). Request-time reads are unaffected.
 */
export async function getStaticProductParams(): Promise<{ slug: string }[]> {
  try {
    return prerenderSlugs((await getCatalog()).products).map((slug) => ({ slug }));
  } catch (e) {
    if (e instanceof FmsError) return [];
    throw e;
  }
}
