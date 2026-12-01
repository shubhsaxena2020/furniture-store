import { fetchOrder, FmsError } from "@/lib/fms";
import { verifyOrderToken } from "@/lib/sign";

export const dynamic = "force-dynamic";

/** Live order status for the tracking page (polled while it is open). */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const t = new URL(req.url).searchParams.get("t");
  if (!/^[0-9a-f-]{36}$/.test(id) || !verifyOrderToken(id, t)) return Response.json({ error: { code: "forbidden", message: "This order link is not valid." } }, { status: 403 });
  try {
    return Response.json({ data: await fetchOrder(id, true) }, { headers: { "cache-control": "no-store" } });
  } catch (e) {
    const err = e as FmsError;
    return Response.json({ error: { code: err.code, message: err.message } }, { status: err.status === 404 ? 404 : 503 });
  }
}
