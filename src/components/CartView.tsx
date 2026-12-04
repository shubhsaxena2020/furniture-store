"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { formatINR } from "@/lib/money";
import { paymentOptions } from "@/lib/cart";
import type { PricedCartView } from "@/lib/cart-server";
import { Icon } from "./Icon";
import { useStore } from "./store-provider";

export function usePricedCart(initial: PricedCartView | null, live = true) {
  const { cart, ready } = useStore();
  const [priced, setPriced] = useState<PricedCartView | null>(initial);
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    if (!ready) return;
    const ctl = new AbortController();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loading flag for the live price check
    setLoading(true);
    fetch("/api/cart", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ cart, live }), signal: ctl.signal })
      .then((r) => r.json())
      .then((j: { priced?: PricedCartView }) => {
        if (j.priced) setPriced(j.priced);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
    return () => ctl.abort();
  }, [cart, ready, live]);
  return { priced, loading };
}

export function Totals({ priced }: { priced: PricedCartView }) {
  return (
    <dl className="num space-y-2 text-[0.95rem]">
      <div className="flex justify-between">
        <dt>Items ({priced.count})</dt>
        <dd>{formatINR(priced.mrpTotal)}</dd>
      </div>
      {priced.savings > 0 && (
        <div className="flex justify-between text-ok">
          <dt>You save on MRP</dt>
          <dd>−{formatINR(priced.savings)}</dd>
        </div>
      )}
      <div className="flex justify-between">
        <dt>Delivery and installation</dt>
        <dd>Free</dd>
      </div>
      <div className="flex justify-between border-t border-rule pt-2 text-lg font-semibold">
        <dt>Total</dt>
        <dd data-testid="cart-total">{formatINR(priced.total)}</dd>
      </div>
      {priced.gstByRate.map((g) => (
        <div key={g.rate} className="flex justify-between text-sm text-muted">
          <dt>Includes GST {g.rate}%</dt>
          <dd>{formatINR(g.amount)}</dd>
        </div>
      ))}
    </dl>
  );
}

export function CartView({ initial }: { initial: PricedCartView | null }) {
  const store = useStore();
  const { priced, loading } = usePricedCart(initial);
  const reduce = useReducedMotion();
  if (!store.ready && !initial) return <div className="h-48 animate-pulse bg-rule-2/40" />;
  if (!priced || priced.lines.length === 0)
    return (
      <div className="border border-dashed border-rule p-10 text-center" data-testid="cart-empty">
        <p className="font-display text-2xl font-semibold">Your cart is empty</p>
        <p className="mt-2 text-graphite-2">Start with what you need most: a bed, a sofa or storage.</p>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <Link href="/c/beds" className="rounded bg-graphite px-5 py-3 font-medium text-white">
            Shop beds
          </Link>
          <Link href="/c/sofas" className="rounded border border-graphite px-5 py-3 font-medium">
            Shop sofas
          </Link>
        </div>
      </div>
    );
  const opts = paymentOptions(priced);
  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_380px]">
      <ul className="divide-y divide-rule border-y border-rule" data-testid="cart-lines">
        <AnimatePresence initial={false}>
          {priced.lines.map((l0) => {
            // quantities come from the local cart (instant); prices from the server
            const l = { ...l0, qty: store.cart.lines.find((x) => x.sku === l0.sku)?.qty ?? l0.qty };
            if (!store.cart.lines.some((x) => x.sku === l0.sku) && store.ready) return null;
            return (
            <motion.li key={l.sku} layout={!reduce} exit={reduce ? undefined : { opacity: 0, height: 0 }} className="flex gap-4 py-5">
              <Link href={`/p/${l.slug}?v=${l.sku}`} aria-hidden="true" tabIndex={-1} className="art drafting block size-24 shrink-0 border border-rule-2 sm:size-28">
                <svg viewBox={l.art.viewBox} aria-hidden="true" dangerouslySetInnerHTML={{ __html: l.art.svg }} />
              </Link>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap justify-between gap-2">
                  <div>
                    <Link href={`/p/${l.slug}?v=${l.sku}`} className="font-medium hover:text-indigo">
                      {l.name}
                    </Link>
                    {l.variantName !== "Standard" && <p className="text-sm text-muted">{l.variantName}</p>}
                  </div>
                  <p className="num font-semibold">{formatINR(l.lineTotal)}</p>
                </div>
                <p className="mt-1 text-sm">
                  {l.short ? (
                    <span className="text-danger">Only {l.available} left. Reduce the quantity to continue.</span>
                  ) : l.madeToOrder ? (
                    <span className="text-graphite-2">Made to order, about {l.leadDays} days</span>
                  ) : (
                    <span className="text-ok">Ready to ship</span>
                  )}
                </p>
                <div className="mt-3 flex items-center gap-4">
                  <div className="flex h-10 items-center rounded border border-rule bg-sheet" role="group" aria-label={`Quantity of ${l.name}`}>
                    <button type="button" className="grid h-full w-10 place-items-center" aria-label="One fewer" onClick={() => store.setQty(l.sku, l.qty - 1)}>
                      <Icon name="minus" size={14} />
                    </button>
                    <span className="num w-7 text-center" data-testid="line-qty">
                      {l.qty}
                    </span>
                    <button type="button" className="grid h-full w-10 place-items-center disabled:opacity-40" aria-label="One more" disabled={l.qty >= 20} onClick={() => store.setQty(l.sku, l.qty + 1)}>
                      <Icon name="plus" size={14} />
                    </button>
                  </div>
                  <button type="button" className="flex items-center gap-1 text-sm text-muted hover:text-danger" onClick={() => store.remove(l.sku)}>
                    <Icon name="trash" size={16} /> Remove
                  </button>
                  <span className="num ml-auto hidden text-sm text-muted sm:inline">{formatINR(l.unitPrice)} each</span>
                </div>
              </div>
            </motion.li>
            );
          })}
        </AnimatePresence>
      </ul>
      <aside className="h-fit border border-rule bg-sheet p-5 lg:sticky lg:top-24" aria-label="Order summary">
        <h2 className="mb-4 font-display text-xl font-semibold">Summary</h2>
        <Totals priced={priced} />
        {priced.hasMadeToOrder && <p className="mt-4 text-sm text-graphite-2">Your cart has made-to-order pieces: pay a {formatINR(opts.find((o) => o.mode === "advance")!.payNow)} advance now, or the full amount by UPI.</p>}
        {!priced.hasMadeToOrder && opts.find((o) => o.mode === "cod")?.allowed && <p className="mt-4 text-sm text-graphite-2">Pay by UPI now, or pay on delivery.</p>}
        <Link
          href={priced.hasShort ? "#" : "/checkout"}
          aria-disabled={priced.hasShort}
          className={`mt-5 grid h-12 place-items-center rounded font-medium text-white ${priced.hasShort ? "pointer-events-none bg-muted" : "bg-graphite hover:bg-indigo"}`}
          data-testid="go-checkout"
        >
          Checkout
        </Link>
        <p className="mt-3 text-xs text-muted" aria-live="polite">
          {loading ? "Checking stock…" : priced.live ? "Stock checked just now with our godown." : "Stock is checked again at checkout."}
        </p>
      </aside>
    </div>
  );
}
