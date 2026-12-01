import { getCatalog } from "@/lib/catalog";
import { buildIndex, search, SEARCH_ENGINE, type SearchIndex } from "@/ai/search";
import { formatINR } from "@/lib/money";

let cached: { at: number; index: SearchIndex } | null = null;

export async function GET(req: Request) {
  const u = new URL(req.url);
  const q = (u.searchParams.get("q") ?? "").slice(0, 100);
  const limit = Math.min(48, Math.max(1, Number(u.searchParams.get("limit") ?? 12) || 12));
  if (q.trim().length < 2) return Response.json({ engine: SEARCH_ENGINE, hits: [] });
  if (!cached || Date.now() - cached.at > 300_000) cached = { at: Date.now(), index: buildIndex((await getCatalog()).products) };
  const r = search(cached.index, q, limit);
  return Response.json(
    { engine: SEARCH_ENGINE, hits: r.hits.map((h) => ({ slug: h.product.slug, name: h.product.name, type: h.product.typeLabel, sku: h.variant.sku, price: formatINR(h.variant.price) })), relaxed: r.relaxed, corrections: r.query.corrections },
    { headers: { "cache-control": "public, max-age=60, s-maxage=300" } },
  );
}
