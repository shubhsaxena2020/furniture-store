import { z } from "zod";
import { writeAccount } from "@/lib/session";
import { emailSchema, firstIssue, nameSchema, optional, phoneSchema, pincodeSchema } from "@/lib/validate";

export const dynamic = "force-dynamic";

const Body = z.object({ name: nameSchema, phone: phoneSchema, email: optional(emailSchema), address: optional(z.string().trim().max(240)), city: optional(z.string().trim().max(60)), pincode: optional(pincodeSchema) });

/** OTP-less sign-in: remembers who you are on this device only (signed cookie, no password, no database). */
export async function POST(req: Request) {
  const p = Body.safeParse(await req.json().catch(() => ({})));
  if (!p.success) return Response.json({ error: { message: firstIssue(p.error) } }, { status: 422 });
  await writeAccount(p.data);
  return Response.json({ ok: true });
}

export async function DELETE() {
  await writeAccount(null);
  return Response.json({ ok: true });
}
