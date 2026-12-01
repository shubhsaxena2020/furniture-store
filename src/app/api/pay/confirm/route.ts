import { revalidateTag } from "next/cache";
import { z } from "zod";
import { FmsError, orderTag, recordPayment } from "@/lib/fms";
import { gateway } from "@/lib/payments/sandbox";

export const dynamic = "force-dynamic";

const Body = z.object({ intent: z.string().max(2000), outcome: z.enum(["success", "failure"]) });

/** Simulated bank answer (SANDBOX). A capture is recorded in furniture-ms as a UPI receipt with an SBX- reference. */
export async function POST(req: Request) {
  const p = Body.safeParse(await req.json().catch(() => ({})));
  if (!p.success) return Response.json({ error: { code: "invalid", message: "Bad request." } }, { status: 400 });
  const r = gateway.confirm(p.data.intent, { outcome: p.data.outcome });
  if (r.status !== "captured") return Response.json({ status: r.status, message: r.reason }, { status: r.status === "failed" ? 200 : 400 });
  try {
    const rec = await recordPayment(r.orderId, { mode: "upi", amount: r.amount, reference: r.reference }, `dkp-${r.reference}`);
    revalidateTag(orderTag(r.orderId), { expire: 0 });
    return Response.json({ status: "captured", receipt: rec.data.receipt, amount: rec.data.amount, duplicate: rec.data.duplicate, order: rec.data.order });
  } catch (e) {
    const err = e as FmsError;
    if (err.code === "overpayment") return Response.json({ status: "failed", message: "This amount is more than what is due. Refresh the order to see the balance." }, { status: 409 });
    return Response.json({ status: "error", message: "The payment could not be recorded. Nothing was charged (sandbox). Try again." }, { status: 503 });
  }
}
