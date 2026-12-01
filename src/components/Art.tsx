import type { Product, Variant } from "@/lib/catalog-model";
import { productSvg } from "@/art/product-art";
import type { View } from "@/art/render";

type Props = {
  product: Pick<Product, "type" | "slug" | "name">;
  variant: Pick<Variant, "options" | "name" | "footprint" | "dims">;
  view?: View;
  draw?: boolean;
  aspect?: number;
  className?: string;
  title?: string;
};

/** Inline SVG product drawing (no network request, so it can be the LCP element without delay). */
export function ProductArt({ product, variant, view = "front", draw, aspect, className, title }: Props) {
  const a = productSvg(product, variant, { view, draw, aspect });
  const label = title ?? `${product.name}${variant.name && variant.name !== "Standard" ? `, ${variant.name}` : ""}: ${view === "plan" ? "top view with dimensions" : view === "measured" ? "front view with dimensions" : "drawing"}`;
  return (
    <span className={`art block ${draw ? "draw-in" : ""} ${className ?? ""}`}>
      <svg viewBox={a.viewBox} role="img" aria-label={label} preserveAspectRatio="xMidYMid meet" dangerouslySetInnerHTML={{ __html: a.svg }} />
    </span>
  );
}
