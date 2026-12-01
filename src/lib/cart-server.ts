import "server-only";
import { productSvg } from "@/art/product-art";
import { priceCart, type Cart, type PricedCart } from "./cart";
import { getCatalog } from "./catalog";
import { fetchStock } from "./fms";

export type PricedLineView = PricedCart["lines"][number] & { art: { svg: string; viewBox: string }; finish: string | null; size: string | null };
export type PricedCartView = Omit<PricedCart, "lines"> & { lines: PricedLineView[]; live: boolean };

/** Prices a cart from the catalogue; with `live`, availability comes from furniture-ms right now. */
export async function priceCartView(cart: Cart, live = false): Promise<PricedCartView> {
  const cat = await getCatalog();
  let stock: Map<string, number> | undefined;
  let liveOk = false;
  if (live && cart.lines.length) {
    try {
      const s = await fetchStock(cart.lines.map((l) => l.sku));
      stock = new Map(s.filter((x) => x.found).map((x) => [x.sku, x.available ?? 0]));
      liveOk = true;
    } catch {
      stock = undefined;
    }
  }
  const priced = priceCart(cart, (sku) => cat.bySku.get(sku), stock);
  return {
    ...priced,
    live: liveOk,
    lines: priced.lines.map((l) => {
      const hit = cat.bySku.get(l.sku)!;
      const a = productSvg(hit.product, hit.variant, { aspect: 1 });
      return { ...l, art: { svg: a.svg, viewBox: a.viewBox }, finish: hit.variant.finishLabel, size: hit.variant.sizeLabel };
    }),
  };
}
