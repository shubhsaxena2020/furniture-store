import { fetchCategories } from "@/lib/fms";

export const dynamic = "force-dynamic";

/** Store health: is the back office reachable with our key? */
export async function GET() {
  const t = Date.now();
  try {
    const cats = await fetchCategories();
    return Response.json({ ok: true, backOffice: "reachable", categories: cats.length, ms: Date.now() - t }, { headers: { "cache-control": "no-store" } });
  } catch (e) {
    return Response.json({ ok: false, backOffice: (e as Error).message }, { status: 503, headers: { "cache-control": "no-store" } });
  }
}
