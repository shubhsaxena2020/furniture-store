"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { formatINR } from "@/lib/money";
import type { PricedCartView } from "@/lib/cart-server";
import { Icon } from "./Icon";
import { useStore } from "./store-provider";

/** Slides in after "Add to cart": what was added, the cart total, and the way to checkout. */
export function CartDrawer() {
  const { drawer, closeDrawer, cart } = useStore();
  const [priced, setPriced] = useState<PricedCartView | null>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    if (!drawer.open) return;
    const ctl = new AbortController();
    fetch("/api/cart", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ cart }), signal: ctl.signal })
      .then((r) => r.json())
      .then((j: { priced?: PricedCartView }) => {
        if (j.priced) setPriced(j.priced);
      })
      .catch(() => {});
    return () => ctl.abort();
  }, [drawer.open, cart]);

  useEffect(() => {
    if (!drawer.open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeDrawer();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawer.open, closeDrawer]);

  const added = priced?.lines.find((l) => l.sku === drawer.sku);

  return (
    <AnimatePresence>
      {drawer.open && (
        <motion.div className="fixed inset-0 z-50" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
          <button type="button" aria-label="Close" className="absolute inset-0 bg-graphite/35" onClick={closeDrawer} />
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="Added to cart"
            data-testid="cart-drawer"
            className="absolute inset-y-0 right-0 flex w-[min(100vw,420px)] flex-col bg-sheet shadow-2xl"
            initial={reduce ? false : { x: 60, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={reduce ? { opacity: 0 } : { x: 60, opacity: 0 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="flex items-center justify-between border-b border-rule px-5 py-4">
              <p className="flex items-center gap-2 font-medium text-ok">
                <Icon name="check" /> Added to your cart
              </p>
              <button type="button" onClick={closeDrawer} className="p-1" aria-label="Close">
                <Icon name="close" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-5 py-5">
              {added ? (
                <div className="flex gap-4">
                  <span className="art drafting block size-24 shrink-0 border border-rule-2">
                    <svg viewBox={added.art.viewBox} aria-hidden="true" dangerouslySetInnerHTML={{ __html: added.art.svg }} />
                  </span>
                  <div className="min-w-0">
                    <p className="font-medium">{added.name}</p>
                    {added.variantName !== "Standard" && <p className="text-sm text-muted">{added.variantName}</p>}
                    <p className="num mt-1">
                      {added.qty} × {formatINR(added.unitPrice)}
                    </p>
                    <p className="mt-1 text-sm text-muted">{added.madeToOrder ? `Made to order, about ${added.leadDays} days` : "Ready to ship"}</p>
                  </div>
                </div>
              ) : (
                <div className="h-24 animate-pulse bg-rule-2/50" />
              )}
              {priced && (
                <dl className="num mt-6 space-y-1 border-t border-rule-2 pt-4 text-sm">
                  <div className="flex justify-between">
                    <dt>
                      Cart ({priced.count} {priced.count === 1 ? "item" : "items"})
                    </dt>
                    <dd className="font-semibold">{formatINR(priced.total)}</dd>
                  </div>
                  <div className="flex justify-between text-muted">
                    <dt>Includes GST</dt>
                    <dd>{formatINR(priced.gst)}</dd>
                  </div>
                  <div className="flex justify-between text-muted">
                    <dt>Delivery & installation</dt>
                    <dd>Free in our area</dd>
                  </div>
                </dl>
              )}
            </div>
            <div className="grid gap-2 border-t border-rule px-5 py-4">
              <Link href="/checkout" onClick={closeDrawer} className="grid h-12 place-items-center rounded bg-graphite font-medium text-white hover:bg-indigo">
                Checkout
              </Link>
              <Link href="/cart" onClick={closeDrawer} className="grid h-11 place-items-center rounded border border-graphite font-medium hover:border-indigo hover:text-indigo">
                View cart
              </Link>
              <button type="button" onClick={closeDrawer} className="py-1 text-sm text-muted underline">
                Continue shopping
              </button>
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
