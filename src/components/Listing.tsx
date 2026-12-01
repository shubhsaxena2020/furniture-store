"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Icon } from "./Icon";

export type ListingItem = {
  slug: string;
  type: string;
  price: number;
  sizes: string[];
  finishes: string[];
  woods: string[];
  ready: boolean;
  madeToOrder: boolean;
  discount: number;
  popularity: number;
  updated: string;
  seats: number | null;
};

const BANDS: { id: string; label: string; min: number; max: number }[] = [
  { id: "u10", label: "Under ₹10,000", min: 0, max: 1_000_000 },
  { id: "10-25", label: "₹10,000 – ₹25,000", min: 1_000_000, max: 2_500_000 },
  { id: "25-50", label: "₹25,000 – ₹50,000", min: 2_500_000, max: 5_000_000 },
  { id: "50-1l", label: "₹50,000 – ₹1,00,000", min: 5_000_000, max: 10_000_000 },
  { id: "1l", label: "Above ₹1,00,000", min: 10_000_000, max: Infinity },
];

const SORTS = [
  ["popular", "Most popular"],
  ["price-asc", "Price: low to high"],
  ["price-desc", "Price: high to low"],
  ["discount", "Biggest saving"],
  ["new", "Newest"],
] as const;

type Facet = "type" | "price" | "size" | "finish" | "wood" | "avail";
const FACETS: Facet[] = ["type", "price", "size", "finish", "wood", "avail"];
const FACET_LABEL: Record<Facet, string> = { type: "Type", price: "Price", size: "Size", finish: "Finish & fabric", wood: "Wood", avail: "Availability" };

function matches(it: ListingItem, f: Facet, vals: string[]) {
  if (!vals.length) return true;
  switch (f) {
    case "type":
      return vals.includes(it.type);
    case "price":
      return BANDS.filter((b) => vals.includes(b.id)).some((b) => it.price >= b.min && it.price < b.max);
    case "size":
      return it.sizes.some((s) => vals.includes(s));
    case "finish":
      return it.finishes.some((s) => vals.includes(s));
    case "wood":
      return it.woods.some((s) => vals.includes(s));
    case "avail":
      return (vals.includes("ready") && it.ready) || (vals.includes("mto") && it.madeToOrder);
  }
}

/** Client-side filters and sort over the category's products; the cards themselves are server-rendered. */
export function Listing({ items, cards, typeLabels }: { items: ListingItem[]; cards: Record<string, React.ReactNode>; typeLabels: Record<string, string> }) {
  const initial = useSearchParams();
  // Filters live in local state (instant), mirrored to the URL with history.replaceState (no server round-trip).
  const [params, setParams] = useState(() => new URLSearchParams(initial.toString()));
  const path = usePathname();
  const reduce = useReducedMotion();
  const [sheet, setSheet] = useState(false);

  const sel = useMemo(() => Object.fromEntries(FACETS.map((f) => [f, (params.get(f) ?? "").split(",").filter(Boolean)])) as Record<Facet, string[]>, [params]);
  const sort = (params.get("sort") ?? "popular") as (typeof SORTS)[number][0];

  const options = useMemo(() => {
    const uniq = (xs: string[]) => [...new Set(xs)].sort();
    return {
      type: uniq(items.map((i) => i.type)).map((v) => ({ v, label: typeLabels[v] ?? v })),
      price: BANDS.filter((b) => items.some((i) => i.price >= b.min && i.price < b.max)).map((b) => ({ v: b.id, label: b.label })),
      size: uniq(items.flatMap((i) => i.sizes)).map((v) => ({ v, label: v })),
      finish: uniq(items.flatMap((i) => i.finishes)).map((v) => ({ v, label: v })),
      wood: uniq(items.flatMap((i) => i.woods)).map((v) => ({ v, label: v })),
      avail: [
        { v: "ready", label: "Ready to ship" },
        { v: "mto", label: "Made to order" },
      ].filter((o) => items.some((i) => (o.v === "ready" ? i.ready : i.madeToOrder))),
    } as Record<Facet, { v: string; label: string }[]>;
  }, [items, typeLabels]);

  const shown = useMemo(() => {
    const list = items.filter((it) => FACETS.every((f) => matches(it, f, sel[f])));
    const by: Record<string, (a: ListingItem, b: ListingItem) => number> = {
      popular: (a, b) => b.popularity - a.popularity || a.price - b.price,
      "price-asc": (a, b) => a.price - b.price,
      "price-desc": (a, b) => b.price - a.price,
      discount: (a, b) => b.discount - a.discount || a.price - b.price,
      new: (a, b) => b.updated.localeCompare(a.updated),
    };
    return list.sort(by[sort] ?? by.popular);
  }, [items, sel, sort]);

  /** Count if this value were toggled on with the other facets as they are. */
  const countFor = (f: Facet, v: string) => items.filter((it) => FACETS.every((g) => (g === f ? matches(it, f, [v]) : matches(it, g, sel[g])))).length;

  const update = (next: Partial<Record<Facet | "sort", string[] | string>>) => {
    const p = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(next)) {
      const s = Array.isArray(v) ? v.join(",") : v ?? "";
      if (!s || (k === "sort" && s === "popular")) p.delete(k);
      else p.set(k, s);
    }
    setParams(p);
    const q = p.toString();
    window.history.replaceState(window.history.state, "", q ? `${path}?${q}` : path);
  };
  const toggle = (f: Facet, v: string) => update({ [f]: sel[f].includes(v) ? sel[f].filter((x) => x !== v) : [...sel[f], v] });
  const active = FACETS.flatMap((f) => sel[f].map((v) => ({ f, v, label: options[f].find((o) => o.v === v)?.label ?? v })));

  useEffect(() => {
    if (!sheet) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [sheet]);

  const panel = (
    <div className="space-y-6">
      {FACETS.filter((f) => options[f].length > 1 || (f === "avail" && options[f].length)).map((f) => (
        <fieldset key={f}>
          <legend className="mb-2 text-sm font-semibold">{FACET_LABEL[f]}</legend>
          <ul className="space-y-1.5">
            {options[f].map((o) => {
              const n = countFor(f, o.v);
              const on = sel[f].includes(o.v);
              return (
                <li key={o.v}>
                  <label className={`flex cursor-pointer items-center gap-2.5 text-[0.9375rem] ${!n && !on ? "opacity-45" : ""}`}>
                    <input type="checkbox" className="size-4 accent-indigo" checked={on} disabled={!n && !on} onChange={() => toggle(f, o.v)} />
                    <span className="flex-1">{o.label}</span>
                    <span className="num text-xs text-muted">{n}</span>
                  </label>
                </li>
              );
            })}
          </ul>
        </fieldset>
      ))}
    </div>
  );

  return (
    <div className="lg:grid lg:grid-cols-[240px_1fr] lg:gap-10">
      <aside className="hidden lg:block" aria-label="Filters">
        <div className="sticky top-24">{panel}</div>
      </aside>
      <div>
        <div className="sticky top-16 z-20 -mx-4 flex items-center gap-3 border-b border-rule bg-vellum/95 px-4 py-2.5 backdrop-blur md:-mx-6 md:px-6 lg:static lg:mx-0 lg:border-0 lg:bg-transparent lg:px-0 lg:py-0 lg:backdrop-blur-none">
          <button type="button" onClick={() => setSheet(true)} className="flex h-10 items-center gap-2 rounded border border-rule bg-sheet px-3 text-sm lg:hidden" data-testid="open-filters">
            <Icon name="filter" size={16} /> Filters{active.length ? ` (${active.length})` : ""}
          </button>
          <p className="num text-sm text-muted" aria-live="polite" data-testid="result-count">
            {shown.length} {shown.length === 1 ? "piece" : "pieces"}
          </p>
          <label className="ml-auto flex items-center gap-2 text-sm">
            <span className="hidden sm:inline">Sort</span>
            <select value={sort} onChange={(e) => update({ sort: e.target.value })} aria-label="Sort by" className="h-10 rounded border border-rule bg-sheet px-2 text-sm" data-testid="sort">
              {SORTS.map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </label>
        </div>
        {active.length > 0 && (
          <ul className="mt-3 flex flex-wrap gap-2" aria-label="Active filters">
            <AnimatePresence initial={false}>
              {active.map((a) => (
                <motion.li key={`${a.f}:${a.v}`} layout={!reduce} initial={reduce ? false : { opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }}>
                  <button type="button" onClick={() => toggle(a.f, a.v)} className="flex items-center gap-1 rounded-full border border-indigo/40 bg-indigo-wash px-3 py-1 text-sm text-indigo" aria-label={`Remove filter ${a.label}`}>
                    {a.label} <Icon name="close" size={14} />
                  </button>
                </motion.li>
              ))}
            </AnimatePresence>
            <li>
              <button type="button" onClick={() => update(Object.fromEntries(FACETS.map((f) => [f, []])))} className="px-2 py-1 text-sm underline">
                Clear all
              </button>
            </li>
          </ul>
        )}
        {shown.length === 0 ? (
          <div className="mt-10 border border-dashed border-rule p-8 text-center">
            <p className="font-medium">Nothing matches all of these filters.</p>
            <button type="button" className="mt-2 text-indigo underline" onClick={() => update(Object.fromEntries(FACETS.map((f) => [f, []])))}>
              Clear the filters
            </button>
          </div>
        ) : (
          <>
          <h2 className="sr-only">Products</h2>
          <motion.ul layout={!reduce} className="mt-5 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 xl:grid-cols-4" data-testid="product-grid">
            <AnimatePresence initial={false} mode="popLayout">
              {shown.map((it) => (
                <motion.li key={it.slug} layout={!reduce} initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
                  {cards[it.slug]}
                </motion.li>
              ))}
            </AnimatePresence>
          </motion.ul>
          </>
        )}
      </div>
      <AnimatePresence>
        {sheet && (
          <motion.div className="fixed inset-0 z-50 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <button type="button" aria-label="Close filters" className="absolute inset-0 bg-graphite/40" onClick={() => setSheet(false)} />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Filters"
              className="absolute inset-x-0 bottom-0 flex max-h-[85dvh] flex-col rounded-t-lg bg-sheet"
              initial={reduce ? false : { y: 60 }}
              animate={{ y: 0 }}
              exit={{ y: 60, opacity: 0 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="flex items-center justify-between border-b border-rule px-5 py-3">
                <p className="font-medium">Filters</p>
                <button type="button" onClick={() => setSheet(false)} aria-label="Close filters" className="p-1">
                  <Icon name="close" />
                </button>
              </div>
              <div className="overflow-y-auto px-5 py-5">{panel}</div>
              <div className="border-t border-rule p-4">
                <button type="button" onClick={() => setSheet(false)} className="h-12 w-full rounded bg-graphite font-medium text-white" data-testid="apply-filters">
                  Show {shown.length} {shown.length === 1 ? "piece" : "pieces"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
