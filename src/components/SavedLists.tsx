"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { formatINR } from "@/lib/money";
import { useStore } from "./store-provider";

type Summary = {
  slug: string;
  name: string;
  category: { slug: string; name: string };
  typeLabel: string;
  from: number;
  fromMrp: number;
  ready: boolean;
  kind: string;
  lead_days: number;
  warranty_months: number;
  gst_rate: number;
  sku: string;
  variants: { sku: string; name: string; price: number; status: string; footprint: { w: number; d: number; h: number; approx: boolean } | null; finish: string | null; size: string | null }[];
  woods: string[];
  specs: { k: string; v: string }[];
  art: { svg: string; viewBox: string };
};

function useSummaries(slugs: string[], ready: boolean) {
  const [data, setData] = useState<Summary[] | null>(null);
  const key = slugs.join(",");
  useEffect(() => {
    if (!ready) return;
    if (!key) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- nothing to fetch
      setData([]);
      return;
    }
    fetch(`/api/products?slugs=${key}`)
      .then((r) => r.json())
      .then((j: { data: Summary[] }) => setData(slugs.map((s) => j.data.find((d) => d.slug === s)).filter((x): x is Summary => !!x)))
      .catch(() => setData([]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, ready]);
  return data;
}

const Art = ({ s }: { s: Summary }) => (
  <span className="art drafting block aspect-[4/3] border border-rule-2 p-2">
    <svg viewBox={s.art.viewBox} aria-hidden="true" dangerouslySetInnerHTML={{ __html: s.art.svg }} />
  </span>
);

export function WishlistView() {
  const { wishlist, toggleWish, add, ready } = useStore();
  const data = useSummaries(wishlist, ready);
  if (!data) return <div className="h-40 animate-pulse bg-rule-2/40" />;
  if (!data.length)
    return (
      <p className="mt-6 text-graphite-2" data-testid="wishlist-empty">
        Nothing saved yet. Tap the heart on any piece to keep it here.{" "}
        <Link href="/" className="text-indigo underline">
          Browse the catalogue
        </Link>
      </p>
    );
  return (
    <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4" data-testid="wishlist">
      {data.map((s) => (
        <li key={s.slug}>
          <Link href={`/p/${s.slug}`}>
            <Art s={s} />
          </Link>
          <Link href={`/p/${s.slug}`} className="mt-2 block font-medium hover:text-indigo">
            {s.name}
          </Link>
          <p className="num text-sm">{formatINR(s.from)}</p>
          <div className="mt-2 flex gap-3 text-sm">
            <button type="button" className="text-indigo underline" onClick={() => add(s.sku, 1)}>
              Add to cart
            </button>
            <button type="button" className="text-muted underline" onClick={() => toggleWish(s.slug)}>
              Remove
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}

export function CompareView() {
  const { compare, toggleCompare, clearCompare, ready } = useStore();
  const data = useSummaries(compare, ready);
  if (!data) return <div className="h-40 animate-pulse bg-rule-2/40" />;
  if (!data.length)
    return (
      <p className="mt-6 text-graphite-2" data-testid="compare-empty">
        Tick “Compare” on up to 4 pieces in any listing to see them side by side.
      </p>
    );
  const rows: [string, (s: Summary) => React.ReactNode][] = [
    ["Price", (s) => <span className="num">from {formatINR(s.from)}</span>],
    ["MRP", (s) => <span className="num">{formatINR(s.fromMrp)}</span>],
    ["Type", (s) => s.typeLabel],
    ["Availability", (s) => (s.ready ? "Ready to ship" : s.kind === "stock" ? "Out of stock" : `Made to order, ~${s.lead_days} days`)],
    ["Sizes", (s) => [...new Set(s.variants.map((v) => v.size).filter(Boolean))].join(", ") || "One size"],
    ["Finishes", (s) => [...new Set(s.variants.map((v) => v.finish).filter(Boolean))].join(", ") || "—"],
    ["Wood", (s) => s.woods.join(", ") || "—"],
    [
      "W × D × H",
      (s) => {
        const f = s.variants.find((v) => v.footprint)?.footprint;
        return f ? <span className="num">{`${f.w} × ${f.d} × ${f.h} in${f.approx ? " (approx.)" : ""}`}</span> : "—";
      },
    ],
    ["Warranty", (s) => (s.warranty_months >= 12 ? `${Math.round(s.warranty_months / 12)} years` : `${s.warranty_months} months`)],
    ["GST", (s) => `${s.gst_rate}% (included)`],
  ];
  return (
    <div className="mt-6 overflow-x-auto" data-testid="compare-table">
      <table className="w-full min-w-[640px] table-fixed border-collapse text-sm">
        <thead>
          <tr>
            <th className="w-32 p-2 text-left align-bottom font-normal text-muted">
              <button type="button" className="underline" onClick={clearCompare}>
                Clear all
              </button>
            </th>
            {data.map((s) => (
              <th key={s.slug} className="p-2 text-left align-top font-normal">
                <Art s={s} />
                <Link href={`/p/${s.slug}`} className="mt-2 block font-medium hover:text-indigo">
                  {s.name}
                </Link>
                <button type="button" className="mt-1 text-xs text-muted underline" onClick={() => toggleCompare(s.slug)}>
                  Remove
                </button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, f]) => (
            <tr key={label} className="border-t border-rule">
              <th scope="row" className="p-2 text-left font-normal text-muted">
                {label}
              </th>
              {data.map((s) => (
                <td key={s.slug} className="p-2 align-top">
                  {f(s)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
