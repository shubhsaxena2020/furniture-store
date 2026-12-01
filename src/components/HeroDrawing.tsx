"use client";

import Link from "next/link";
import { useState } from "react";
import { formatINR } from "@/lib/money";

export type HeroVariant = { sku: string; size: string; price: number; mrp: number; w: number; d: number; h: number; svg: string; viewBox: string; status: string };

/**
 * The one orchestrated moment: a real catalogue bed drawn in indigo line, dimension lines appear, wood
 * fills in. Switching Queen/King redraws it at the other size with the API price. Pure CSS animation
 * (reduced-motion shows the finished drawing).
 */
export function HeroDrawing({ name, slug, variants }: { name: string; slug: string; variants: HeroVariant[] }) {
  const [i, setI] = useState(0);
  const v = variants[i];
  const cm = (n: number) => Math.round(n * 2.54);
  return (
    <figure className="drafting relative border border-rule">
      <div className="art draw-in aspect-[4/3] w-full px-3 pt-4" key={v.sku}>
        <svg viewBox={v.viewBox} role="img" aria-label={`${name}, ${v.size} size, front view with dimensions`} dangerouslySetInnerHTML={{ __html: v.svg }} />
      </div>
      <figcaption className="flex flex-wrap items-end justify-between gap-3 border-t border-rule bg-sheet/80 px-4 py-3">
        <div>
          <Link href={`/p/${slug}?v=${v.sku}`} className="font-medium hover:text-indigo">
            {name}
          </Link>
          <p className="num text-sm text-muted">
            {v.w} × {v.d} in ({cm(v.w)} × {cm(v.d)} cm), {formatINR(v.price)} incl. GST
          </p>
        </div>
        {variants.length > 1 && (
          <div role="radiogroup" aria-label="Bed size" className="flex rounded border border-rule bg-sheet p-0.5 text-sm">
            {variants.map((x, j) => (
              <button
                key={x.sku}
                type="button"
                role="radio"
                aria-checked={j === i}
                onClick={() => setI(j)}
                className={`rounded-sm px-3 py-1.5 transition-colors ${j === i ? "bg-indigo text-white" : "text-graphite-2 hover:text-indigo"}`}
              >
                {x.size}
              </button>
            ))}
          </div>
        )}
      </figcaption>
    </figure>
  );
}
