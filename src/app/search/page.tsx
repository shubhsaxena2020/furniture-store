import type { Metadata } from "next";
import Link from "next/link";
import { getCatalog } from "@/lib/catalog";
import { buildIndex, describe, search, SEARCH_ENGINE } from "@/ai/search";
import { rewriteQuery } from "@/ai/llm";
import { formatINR } from "@/lib/money";
import { ProductCard } from "@/components/ProductCard";

export const metadata: Metadata = { title: "Search", robots: { index: false, follow: true } };

const EXAMPLES = ["almirah", "sofa cum bed", "king bed under 50k walnut", "palang with storage", "3 seater velvet", "ready to ship mattress", "gadda queen", "pooja mandir"];

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams;
  const query = q.slice(0, 100);
  let products;
  try {
    ({ products } = await getCatalog());
  } catch {
    return (
      <div className="mx-auto max-w-[1320px] px-4 pt-8 pb-10 md:px-6">
        <h1 className="font-display text-4xl font-bold" style={{ fontStretch: "80%" }}>
          Search is catching up
        </h1>
        <p className="mt-3 max-w-[60ch] text-graphite-2">Our catalogue service did not answer in time. Refresh in a moment, or browse a category from the menu.</p>
      </div>
    );
  }
  const index = buildIndex(products);
  let engine = SEARCH_ENGINE;
  let effective = query;
  if (query.trim().length >= 2) {
    const rw = await rewriteQuery(query);
    if (rw) {
      effective = rw.query;
      engine = rw.engine;
    }
  }
  const r = query.trim().length >= 2 ? search(index, effective, 48) : null;
  const read = r ? describe(r.query, formatINR) : [];
  return (
    <div className="mx-auto max-w-[1320px] px-4 pt-8 pb-10 md:px-6">
      <h1 className="font-display text-4xl font-bold" style={{ fontStretch: "80%" }}>
        {query ? <>Results for “{query}”</> : "Search the catalogue"}
      </h1>
      <form action="/search" className="mt-5 flex max-w-xl gap-2" role="search">
        <label htmlFor="sq" className="sr-only">
          Search
        </label>
        <input id="sq" name="q" defaultValue={query} placeholder="Type in English or Hinglish: almirah, palang, gadda…" className="h-12 flex-1 rounded border border-rule bg-sheet px-4" />
        <button className="h-12 rounded bg-graphite px-5 font-medium text-white">Search</button>
      </form>
      {r && (
        <div className="mt-4 space-y-1 text-sm text-graphite-2" data-testid="search-explain">
          {read.length > 0 && <p>We read this as: {read.join(", ")}.</p>}
          {r.query.corrections.length > 0 && <p>Corrected spelling: {r.query.corrections.map((c) => `${c.from} → ${c.to}`).join(", ")}.</p>}
          {r.relaxed.length > 0 && <p>Nothing matched every condition, so we ignored: {r.relaxed.join(", ")}.</p>}
          <p className="text-xs text-muted">Answered by: {engine}</p>
        </div>
      )}
      {r && r.hits.length > 0 && (
        <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4" data-testid="search-results">
          {r.hits.map((h, i) => (
            <li key={h.product.slug}>
              <ProductCard p={h.product} sku={h.variant.sku} priority={i < 2} />
            </li>
          ))}
        </ul>
      )}
      {r && r.hits.length === 0 && (
        <div className="mt-8 max-w-xl">
          <p className="font-medium">We have nothing that matches “{query}”.</p>
          <p className="mt-1 text-graphite-2">Our workshop can probably make it. Describe it on the contact page, or try one of these:</p>
        </div>
      )}
      {(!r || r.hits.length === 0) && (
        <ul className="mt-6 flex flex-wrap gap-2">
          {EXAMPLES.map((e) => (
            <li key={e}>
              <Link href={`/search?q=${encodeURIComponent(e)}`} className="block rounded-full border border-rule bg-sheet px-3 py-1.5 text-sm hover:border-indigo hover:text-indigo">
                {e}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
