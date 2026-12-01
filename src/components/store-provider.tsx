"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { addLine, emptyCart, mergeCarts, normalizeCart, removeLine, setQty, type Cart } from "@/lib/cart";

/**
 * Browser state: cart (local storage + server session cookie, newest wins), wishlist and compare lists
 * (local storage only), and a small "added to cart" drawer signal.
 */

type Store = {
  ready: boolean;
  cart: Cart;
  count: number;
  add: (sku: string, qty?: number) => void;
  addMany: (skus: string[]) => void;
  setQty: (sku: string, qty: number) => void;
  remove: (sku: string) => void;
  replace: (c: Cart) => void;
  clear: () => void;
  wishlist: string[];
  toggleWish: (slug: string) => void;
  compare: string[];
  toggleCompare: (slug: string) => boolean;
  clearCompare: () => void;
  drawer: { open: boolean; sku?: string };
  closeDrawer: () => void;
  cartVersion: number;
};

const Ctx = createContext<Store | null>(null);

const read = <T,>(k: string, fallback: T): T => {
  try {
    const v = localStorage.getItem(k);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
};
const write = (k: string, v: unknown) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {
    /* private mode or storage full: the server session copy still works */
  }
};

export const COMPARE_MAX = 4;

export function StoreProvider({ children, initialCart }: { children: React.ReactNode; initialCart?: Cart }) {
  const [ready, setReady] = useState(false);
  const [cart, setCart] = useState<Cart>(initialCart ?? emptyCart());
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [compare, setCompare] = useState<string[]>([]);
  const [drawer, setDrawer] = useState<{ open: boolean; sku?: string }>({ open: false });
  const [cartVersion, setVersion] = useState(0);
  const syncTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const local = normalizeCart(read("dk_cart", null));
    const merged = mergeCarts(local, normalizeCart(initialCart ?? null));
    // eslint-disable-next-line react-hooks/set-state-in-effect -- hydrate from local storage once on mount
    setCart(merged);
    setWishlist(read<string[]>("dk_wish", []).filter((s) => typeof s === "string").slice(0, 60));
    setCompare(read<string[]>("dk_compare", []).filter((s) => typeof s === "string").slice(0, COMPARE_MAX));
    setReady(true);
    if (merged !== initialCart) push(merged);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const push = (c: Cart) => {
    if (syncTimer.current) clearTimeout(syncTimer.current);
    syncTimer.current = setTimeout(() => {
      fetch("/api/cart", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(c) })
        .then(() => setVersion((v) => v + 1))
        .catch(() => {});
    }, 150);
  };

  const commit = useCallback((next: Cart) => {
    setCart(next);
    write("dk_cart", next);
    push(next);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const value = useMemo<Store>(
    () => ({
      ready,
      cart,
      count: cart.lines.reduce((a, l) => a + l.qty, 0),
      add: (sku, qty = 1) => {
        commit(addLine(cart, sku, qty));
        setDrawer({ open: true, sku });
      },
      addMany: (skus) => {
        commit(skus.reduce((c, s) => addLine(c, s, 1), cart));
        setDrawer({ open: true, sku: skus[0] });
      },
      setQty: (sku, qty) => commit(setQty(cart, sku, qty)),
      remove: (sku) => commit(removeLine(cart, sku)),
      replace: (c) => commit({ ...c, updatedAt: Date.now() }),
      clear: () => commit({ lines: [], updatedAt: Date.now() }),
      wishlist,
      toggleWish: (slug) => {
        const next = wishlist.includes(slug) ? wishlist.filter((s) => s !== slug) : [slug, ...wishlist].slice(0, 60);
        setWishlist(next);
        write("dk_wish", next);
      },
      compare,
      toggleCompare: (slug) => {
        if (compare.includes(slug)) {
          const next = compare.filter((s) => s !== slug);
          setCompare(next);
          write("dk_compare", next);
          return true;
        }
        if (compare.length >= COMPARE_MAX) return false;
        const next = [...compare, slug];
        setCompare(next);
        write("dk_compare", next);
        return true;
      },
      clearCompare: () => {
        setCompare([]);
        write("dk_compare", []);
      },
      drawer,
      closeDrawer: () => setDrawer({ open: false }),
      cartVersion,
    }),
    [ready, cart, wishlist, compare, drawer, commit, cartVersion],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore outside StoreProvider");
  return s;
}
