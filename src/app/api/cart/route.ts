import { normalizeCart } from "@/lib/cart";
import { priceCartView } from "@/lib/cart-server";
import { readCart, writeCart } from "@/lib/session";

export const dynamic = "force-dynamic";

/** GET: the server-session cart, priced. PUT: replace it (from the browser copy) and return it priced. POST: price a cart without saving. */
export async function GET(req: Request) {
  const live = new URL(req.url).searchParams.get("live") === "1";
  const cart = await readCart();
  return Response.json({ cart, priced: await priceCartView(cart, live) }, { headers: { "cache-control": "no-store" } });
}

export async function PUT(req: Request) {
  const body = await req.json().catch(() => null);
  const cart = await writeCart(normalizeCart(body));
  return Response.json({ cart }, { headers: { "cache-control": "no-store" } });
}

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { cart?: unknown; live?: boolean } | null;
  const cart = normalizeCart(body?.cart);
  return Response.json({ priced: await priceCartView(cart, !!body?.live) }, { headers: { "cache-control": "no-store" } });
}
