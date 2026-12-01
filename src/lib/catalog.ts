import "server-only";
import { cache } from "react";
import { enrich, type Product } from "./catalog-model";
import { fetchAllProducts, fetchCategories } from "./fms";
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
