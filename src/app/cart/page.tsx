import type { Metadata } from "next";
import { priceCartView } from "@/lib/cart-server";
import { readCart } from "@/lib/session";
import { CartView } from "@/components/CartView";

export const metadata: Metadata = { title: "Your cart", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function CartPage() {
  const cart = await readCart();
  const initial = cart.lines.length ? await priceCartView(cart).catch(() => null) : null;
  return (
    <div className="mx-auto max-w-[1320px] px-4 pt-8 pb-10 md:px-6">
      <h1 className="mb-6 font-display text-4xl font-bold" style={{ fontStretch: "80%" }}>
        Your cart
      </h1>
      <CartView initial={initial} />
    </div>
  );
}
