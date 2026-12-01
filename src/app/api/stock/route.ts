import { fetchStock, FmsError } from "@/lib/fms";

/** Live availability for up to 30 SKUs (the store's key never reaches the browser). */
export async function GET(req: Request) {
  const skus = (new URL(req.url).searchParams.get("sku") ?? "").split(",").map((s) => s.trim()).filter((s) => /^[A-Z0-9-]{3,32}$/.test(s)).slice(0, 30);
  if (!skus.length) return Response.json({ data: [] });
  try {
    return Response.json({ data: await fetchStock(skus) }, { headers: { "cache-control": "public, max-age=15, s-maxage=30" } });
  } catch (e) {
    const err = e as FmsError;
    return Response.json({ error: { code: err.code ?? "unavailable", message: "Live stock is unavailable right now." } }, { status: 503 });
  }
}
