import Link from "next/link";
import Image from "next/image";
import type { Product } from "@/lib/catalog-model";
import { pickVariant } from "@/lib/catalog-model";
import { emiFrom, formatINR } from "@/lib/money";
import { ArtImg } from "./ArtImg";
import { CardActions } from "./CardActions";

export function Availability({ p, compact }: { p: Pick<Product, "ready" | "kind" | "lead_days">; compact?: boolean }) {
  if (p.ready)
    return (
      <span className="inline-flex items-center gap-1.5 text-ok">
        <span className="size-1.5 rounded-full bg-marigold" aria-hidden="true" />
        Ready to ship
      </span>
    );
  if (p.kind === "stock") return <span className="text-danger">Out of stock</span>;
  return <span className="text-graphite-2">{compact ? `Made in ~${p.lead_days} days` : `Made to order in about ${p.lead_days} days`}</span>;
}

/** Listing card. The drawing is inline SVG; owner-uploaded photos (if any) replace it via next/image. */
export function ProductCard({ p, priority, sku }: { p: Product; priority?: boolean; sku?: string }) {
  const v = pickVariant(p, sku);
  const emi = emiFrom(p.from);
  const href = `/p/${p.slug}${sku ? `?v=${encodeURIComponent(sku)}` : ""}`;
  return (
    <article className="group relative flex flex-col" data-testid="product-card">
      <Link href={href} className="drafting relative block aspect-[4/3] overflow-hidden border border-rule-2 transition-colors group-hover:border-indigo/50">
        {p.images[0] ? (
          <Image src={p.images[0]} alt={`${p.name}, ${v.name}`} fill sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw" className="object-cover" priority={priority} />
        ) : (
          <ArtImg slug={p.slug} sku={v.sku} alt={`${p.name}${v.name !== "Standard" ? `, ${v.name}` : ""}, drawing`} priority={priority} className="p-3 transition-transform duration-500 ease-out group-hover:scale-[1.04] motion-reduce:transition-none" />
        )}
      </Link>
      <CardActions slug={p.slug} name={p.name} />
      <div className="mt-3 flex flex-1 flex-col">
        <h3 className="text-[0.95rem] leading-snug font-medium">
          <Link href={href} className="hover:text-indigo">
            {p.name}
          </Link>
        </h3>
        <p className="mt-0.5 text-xs text-muted">
          {p.typeLabel}
          {p.variants.length > 1 ? `, ${p.variants.length} options` : ""}
        </p>
        <p className="num mt-2 flex flex-wrap items-baseline gap-x-2">
          <span className="font-display text-lg font-semibold">
            {p.variants.length > 1 && <span className="text-sm font-normal text-muted">from </span>}
            {formatINR(p.from)}
          </span>
          {p.fromMrp > p.from && (
            <>
              <s className="text-sm text-muted">
                <span className="sr-only">MRP </span>
                {formatINR(p.fromMrp)}
              </s>
              <span className="text-xs text-marigold-ink">{p.maxPctOff}% off</span>
            </>
          )}
        </p>
        {emi && <p className="num text-xs text-muted">EMI from {formatINR(emi)}/month</p>}
        <p className="mt-1.5 text-xs">
          <Availability p={p} compact />
        </p>
      </div>
    </article>
  );
}
