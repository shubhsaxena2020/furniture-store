import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getCategories, getCategoryProducts } from "@/lib/catalog";
import { CATEGORY_META } from "@/lib/site";
import { formatINR } from "@/lib/money";
import { faqLd } from "@/lib/seo";
import { ProductCard } from "@/components/ProductCard";
import { Listing, type ListingItem } from "@/components/Listing";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";

export const revalidate = 600;

export async function generateStaticParams() {
  return Object.keys(CATEGORY_META).map((category) => ({ category }));
}

export async function generateMetadata({ params }: { params: Promise<{ category: string }> }): Promise<Metadata> {
  const { category } = await params;
  const meta = CATEGORY_META[category];
  if (!meta) return {};
  const items = await getCategoryProducts(category);
  const from = items.length ? Math.min(...items.map((p) => p.from)) : 0;
  const title = `${meta.title} online in Kanpur, from ${formatINR(from)}`;
  const description = `${meta.blurb} ${items.length} designs, prices include GST, free delivery and installation in Kanpur and Lucknow. ${meta.intro.split(".")[0]}.`;
  return { title, description, alternates: { canonical: `/c/${category}` }, openGraph: { title, description, url: `/c/${category}` } };
}

export default async function CategoryPage({ params }: { params: Promise<{ category: string }> }) {
  const { category } = await params;
  const meta = CATEGORY_META[category];
  if (!meta) notFound();
  const [products, cats] = await Promise.all([getCategoryProducts(category), getCategories()]);
  const cat = cats.find((c) => c.slug === category);
  const items: ListingItem[] = products.map((p) => ({
    slug: p.slug,
    type: p.type,
    price: p.from,
    sizes: [...new Set(p.variants.map((v) => v.sizeLabel).filter((s): s is string => !!s))],
    finishes: [...new Set(p.variants.map((v) => v.finishLabel).filter((s): s is string => !!s))],
    woods: p.woods,
    ready: p.ready,
    madeToOrder: p.kind !== "stock",
    discount: p.maxPctOff,
    popularity: p.popularity,
    updated: p.updated_at,
    seats: p.seats,
  }));
  const cards = Object.fromEntries(products.map((p, i) => [p.slug, <ProductCard key={p.slug} p={p} priority={i < 2} />]));
  const typeLabels = Object.fromEntries(products.map((p) => [p.type, p.typeLabel]));
  const sorted = [...products].sort((a, b) => b.popularity - a.popularity || a.from - b.from);
  return (
    <div className="mx-auto max-w-[1320px] px-4 pt-6 pb-10 md:px-6">
      <Breadcrumbs items={[{ name: "Home", path: "/" }, { name: meta.title, path: `/c/${category}` }]} />
      <header className="mt-4 mb-8 grid gap-4 border-b border-rule pb-8 md:grid-cols-[1fr_1fr] md:items-end">
        <div>
          <h1 className="font-display text-[2.4rem] leading-none font-bold sm:text-5xl" style={{ fontStretch: "80%" }}>
            {meta.title}{" "}
            <span lang="hi" className="align-middle font-deva text-xl font-normal text-muted">
              {meta.hindi}
            </span>
          </h1>
          <p className="mt-2 text-graphite-2">{meta.blurb}</p>
        </div>
        <p className="max-w-[60ch] text-[0.95rem] text-graphite-2 md:justify-self-end">
          {meta.intro}
          {cat && ` GST ${cat.gst_rate}% is included in every price; warranty up to ${Math.round(cat.warranty_months / 12) || 1} ${cat.warranty_months >= 24 ? "years" : "year"}.`}
        </p>
      </header>
      <Suspense
        fallback={
          <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:ml-[280px] xl:grid-cols-4" data-testid="product-grid">
            {sorted.map((p) => (
              <li key={p.slug}>{cards[p.slug]}</li>
            ))}
          </ul>
        }
      >
        <Listing items={items} cards={cards} typeLabels={typeLabels} />
      </Suspense>
      {meta.guide.length > 0 && (
        <section aria-labelledby="guide" className="mt-20 max-w-[860px]">
          <h2 id="guide" className="font-display text-2xl font-semibold">
            Buying {meta.title.toLowerCase()}: what to check
          </h2>
          <dl className="mt-4 divide-y divide-rule border-y border-rule">
            {meta.guide.map((g) => (
              <div key={g.q} className="py-4">
                <dt className="font-medium">{g.q}</dt>
                <dd className="mt-1 max-w-[68ch] text-graphite-2">{g.a}</dd>
              </div>
            ))}
          </dl>
          <JsonLd data={faqLd(meta.guide)} />
        </section>
      )}
    </div>
  );
}
