import type { Metadata } from "next";
import { priceCartView } from "@/lib/cart-server";
import { readAccount, readCart } from "@/lib/session";
import { CheckoutForm } from "@/components/CheckoutForm";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function CheckoutPage() {
  const [cart, account] = await Promise.all([readCart(), readAccount()]);
  const initial = cart.lines.length ? await priceCartView(cart).catch(() => null) : null;
  return (
    <div className="mx-auto max-w-[1320px] px-4 pt-8 pb-10 md:px-6">
      <h1 className="mb-8 font-display text-4xl font-bold" style={{ fontStretch: "80%" }}>
        Checkout
      </h1>
      <CheckoutForm initial={initial} prefill={account} />
    </div>
  );
}
