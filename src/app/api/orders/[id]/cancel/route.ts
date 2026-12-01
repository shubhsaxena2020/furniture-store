import { revalidateTag } from "next/cache";
import { z } from "zod";
import { cancelOrder, CATALOG_TAG, FmsError, orderTag } from "@/lib/fms";
import { verifyOrderToken } from "@/lib/sign";

export const dynamic = "force-dynamic";

const Body = z.object({ t: z.string().max(40), reason: z.string().trim().max(160).optional() });

/** Cancels an order before dispatch (furniture-ms releases the reserved stock). */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const p = Body.safeParse(await req.json().catch(() => ({})));
  if (!/^[0-9a-f-]{36}$/.test(id) || !p.success || !verifyOrderToken(id, p.data.t)) return Response.json({ error: { code: "forbidden", message: "This order link is not valid." } }, { status: 403 });
  try {
    const r = await cancelOrder(id, `Cancelled by the customer on the website${p.data.reason ? `: ${p.data.reason}` : ""}`, `dkc-${id}`);
    revalidateTag(orderTag(id), { expire: 0 });
    revalidateTag(CATALOG_TAG, "max");
    return Response.json({ data: r.data });
  } catch (e) {
    const err = e as FmsError;
    return Response.json(
      { error: { code: err.code, message: err.status === 422 ? `This order can no longer be cancelled online (${err.message}). Call us and we will help.` : "We could not cancel the order right now. Try again or call us." } },
      { status: err.status && err.status < 500 ? err.status : 503 },
    );
  }
}
