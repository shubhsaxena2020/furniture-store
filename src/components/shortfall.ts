import type { Cart } from "@/lib/cart";

/** Browser-side copy of applyShortfall (the server one lives with node:crypto code). */
export function applyShortfallClient(cart: Cart, items: { sku: string; available: number }[]): Cart {
  const left = new Map(items.map((i) => [i.sku, Math.max(0, i.available)]));
  return {
    lines: cart.lines.flatMap((l) => {
      if (!left.has(l.sku)) return [l];
      const a = left.get(l.sku)!;
      return a > 0 ? [{ sku: l.sku, qty: Math.min(l.qty, a) }] : [];
    }),
    updatedAt: Date.now(),
  };
}
