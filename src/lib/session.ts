import "server-only";
import { cookies } from "next/headers";
import { emptyCart, normalizeCart, type Cart } from "./cart";
import { seal, unseal } from "./sign";

/**
 * Server session in signed, httpOnly cookies (no database): the cart, the checkout reference, the
 * shopper's identity (OTP-less, this device only) and the orders placed from this device.
 */

const SECURE = process.env.NODE_ENV === "production";
const base = { httpOnly: true, sameSite: "lax" as const, secure: SECURE, path: "/" };
const DAY = 86400;

export async function readCart(): Promise<Cart> {
  const raw = unseal<[string, number][] | { l: [string, number][]; t: number }>("cart", (await cookies()).get("dk_cart")?.value);
  if (!raw) return emptyCart();
  const l = Array.isArray(raw) ? raw : raw.l;
  const t = Array.isArray(raw) ? 0 : raw.t;
  return normalizeCart({ lines: l.map(([sku, qty]) => ({ sku, qty })), updatedAt: t });
}

export async function writeCart(c: Cart) {
  const n = normalizeCart(c);
  (await cookies()).set("dk_cart", seal("cart", { l: n.lines.map((x) => [x.sku, x.qty]), t: n.updatedAt }, 30 * DAY), { ...base, maxAge: 30 * DAY });
  return n;
}

export type Account = { name: string; phone: string; email?: string; address?: string; city?: string; pincode?: string; gstin?: string };
export type SavedOrder = { id: string; number: string; ref: string; total: number; date: string };

export async function readAccount(): Promise<Account | null> {
  return unseal<Account>("account", (await cookies()).get("dk_acct")?.value);
}

export async function writeAccount(a: Account | null) {
  const jar = await cookies();
  if (!a) jar.delete("dk_acct");
  else jar.set("dk_acct", seal("account", a, 180 * DAY), { ...base, maxAge: 180 * DAY });
}

export async function readOrders(): Promise<SavedOrder[]> {
  return unseal<SavedOrder[]>("orders", (await cookies()).get("dk_orders")?.value) ?? [];
}

export async function rememberOrder(o: SavedOrder) {
  const list = [o, ...(await readOrders()).filter((x) => x.id !== o.id)].slice(0, 15);
  (await cookies()).set("dk_orders", seal("orders", list, 365 * DAY), { ...base, maxAge: 365 * DAY });
}

/** The external_ref for the shopper's current checkout; rotated after an order is created. */
export async function checkoutRef(create: () => string): Promise<string> {
  const jar = await cookies();
  const cur = unseal<string>("checkout", jar.get("dk_co")?.value);
  if (cur) return cur;
  const ref = create();
  jar.set("dk_co", seal("checkout", ref, 2 * DAY), { ...base, maxAge: 2 * DAY });
  return ref;
}

export async function rotateCheckoutRef() {
  (await cookies()).delete("dk_co");
}
