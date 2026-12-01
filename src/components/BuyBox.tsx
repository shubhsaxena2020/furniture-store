"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { emiPlans, EMI_RATE_PCT, formatINR, gstIncluded } from "@/lib/money";
import { paletteFor } from "@/art/palette";
import { Icon } from "./Icon";
import { LeadForm } from "./LeadForm";
import { useStore } from "./store-provider";
import { useVariant } from "./variant-context";

export type BuyVariant = {
  sku: string;
  name: string;
  size: string | null;
  finish: string | null;
  wood: string | null;
  options: Record<string, string>;
  price: number;
  mrp: number;
  pctOff: number;
  available: number;
  status: "ready" | "made_to_order" | "out_of_stock";
  dims: { w: number; d: number; h: number; approx: boolean } | null;
};

type Axis = "size" | "finish" | "wood";
const AXIS_LABEL: Record<Axis, string> = { size: "Size", finish: "Finish", wood: "Wood" };

export function BuyBox({ slug, name, kind, gstRate, leadDays, warrantyMonths, variants }: { slug: string; name: string; kind: "stock" | "made_to_order" | "both"; gstRate: number; leadDays: number; warrantyMonths: number; variants: BuyVariant[] }) {
  const { sku, setSku } = useVariant();
  const store = useStore();
  const router = useRouter();
  const reduce = useReducedMotion();
  const [live, setLive] = useState<Record<string, number>>({});
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const [emiOpen, setEmiOpen] = useState(false);
  const [custom, setCustom] = useState(false);
  const mainBtn = useRef<HTMLButtonElement>(null);
  const [showBar, setShowBar] = useState(false);

  const v = variants.find((x) => x.sku === sku) ?? variants[0];
  const available = live[v.sku] ?? v.available;
  const status: BuyVariant["status"] = available > 0 ? "ready" : kind === "stock" ? "out_of_stock" : "made_to_order";

  useEffect(() => {
    const ctl = new AbortController();
    fetch(`/api/stock?sku=${variants.map((x) => x.sku).join(",")}`, { signal: ctl.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((j: { data: { sku: string; found: boolean; available?: number }[] } | null) => {
        if (j) setLive(Object.fromEntries(j.data.filter((x) => x.found).map((x) => [x.sku, x.available ?? 0])));
      })
      .catch(() => {});
    return () => ctl.abort();
  }, [variants]);

  useEffect(() => {
    const el = mainBtn.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => setShowBar(!e.isIntersecting && e.boundingClientRect.top < 0), { threshold: 0 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const axes = useMemo(() => (["size", "finish", "wood"] as Axis[]).filter((a) => new Set(variants.map((x) => x[a]).filter(Boolean)).size > 1), [variants]);
  const choose = (a: Axis, val: string) => {
    const exact = variants.find((x) => x[a] === val && axes.every((o) => o === a || x[o] === v[o]));
    const next = exact ?? variants.find((x) => x[a] === val);
    if (next) {
      setSku(next.sku);
      setQty(1);
    }
  };

  const maxQty = status === "ready" ? Math.min(10, available) : 5;
  const plans = emiPlans(v.price);
  const add = () => {
    store.add(v.sku, qty);
    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
  };

  return (
    <div>
      <div className="num flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className="font-display text-[2.2rem] leading-none font-semibold" data-testid="price">
          {formatINR(v.price)}
        </span>
        {v.mrp > v.price && (
          <>
            <s className="text-muted">MRP {formatINR(v.mrp)}</s>
            <span className="rounded-sm bg-marigold px-1.5 py-0.5 text-xs font-semibold">{v.pctOff}% off</span>
          </>
        )}
      </div>
      <p className="num mt-1 text-sm text-graphite-2">
        Inclusive of all taxes (GST {gstRate}%: {formatINR(gstIncluded(v.price, gstRate))}). Free delivery and installation.
      </p>
      {plans.length > 0 && (
        <div className="mt-2 text-sm">
          <button type="button" className="num text-indigo underline" aria-expanded={emiOpen} onClick={() => setEmiOpen((o) => !o)}>
            EMI from {formatINR(plans[plans.length - 1].monthly)}/month
          </button>
          <AnimatePresence initial={false}>
            {emiOpen && (
              <motion.div initial={reduce ? false : { height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                <table className="num mt-2 w-full max-w-sm text-left text-sm">
                  <thead className="text-muted">
                    <tr>
                      <th className="py-1 font-normal">Months</th>
                      <th className="py-1 font-normal">Per month</th>
                      <th className="py-1 font-normal">Interest</th>
                    </tr>
                  </thead>
                  <tbody>
                    {plans.map((p) => (
                      <tr key={p.months} className="border-t border-rule-2">
                        <td className="py-1">{p.months}</td>
                        <td className="py-1">{formatINR(p.monthly)}</td>
                        <td className="py-1">{formatINR(p.interest)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="mt-1 max-w-sm text-xs text-muted">Indicative, at {EMI_RATE_PCT}% a year on credit cards or our finance partner at the showroom. Not a no-cost EMI: the interest is shown above.</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {axes.map((a) => {
        const values = [...new Set(variants.map((x) => x[a]).filter((x): x is string => !!x))];
        return (
          <fieldset key={a} className="mt-6">
            <legend className="mb-2 text-sm">
              {AXIS_LABEL[a]}: <span className="font-medium">{v[a]}</span>
            </legend>
            <div className="flex flex-wrap gap-2">
              {values.map((val) => {
                const sample = variants.find((x) => x[a] === val)!;
                const on = v[a] === val;
                const pal = a === "finish" ? paletteFor(sample.options, sample.name) : null;
                const sw = pal ? (sample.options.fabric ? pal.fab : pal.wood) : null;
                return (
                  <button
                    key={val}
                    type="button"
                    aria-pressed={on}
                    onClick={() => choose(a, val)}
                    className={`flex min-h-11 items-center gap-2 rounded border px-3 text-sm transition-colors ${on ? "border-indigo bg-indigo-wash text-indigo" : "border-rule bg-sheet hover:border-indigo/60"}`}
                    data-testid={`opt-${a}`}
                  >
                    {sw && <span className="size-5 rounded-full border border-graphite/20" style={{ background: sw }} aria-hidden="true" />}
                    {val}
                  </button>
                );
              })}
            </div>
          </fieldset>
        );
      })}

      <div className="mt-6 rounded border border-rule bg-sheet p-4 text-sm" aria-live="polite" data-testid="availability">
        {status === "ready" && (
          <p className="flex items-center gap-2">
            <span className="size-2 rounded-full bg-marigold" aria-hidden="true" />
            <span>
              <span className="font-medium text-ok">Ready to ship</span>
              {available <= 3 ? `, only ${available} left at the godown` : ", in stock at the godown"}
            </span>
          </p>
        )}
        {status === "made_to_order" && (
          <p>
            <span className="font-medium">Made to order</span> in our Panki workshop in about {leadDays} days. Pay a 30% advance (at least ₹5,000) now and the balance before delivery.
          </p>
        )}
        {status === "out_of_stock" && <p className="font-medium text-danger">Out of stock right now.</p>}
        <PincodeCheck madeToOrder={status === "made_to_order"} leadDays={leadDays} productName={name} />
      </div>

      {status !== "out_of_stock" ? (
        <div className="mt-5 flex flex-wrap items-stretch gap-3">
          <div className="flex h-12 items-center rounded border border-rule bg-sheet" role="group" aria-label="Quantity">
            <button type="button" className="grid h-full w-11 place-items-center disabled:opacity-40" aria-label="One fewer" disabled={qty <= 1} onClick={() => setQty((q) => Math.max(1, q - 1))}>
              <Icon name="minus" size={16} />
            </button>
            <span className="num w-8 text-center" aria-live="polite" aria-label={`Quantity ${qty}`}>
              {qty}
            </span>
            <button type="button" className="grid h-full w-11 place-items-center disabled:opacity-40" aria-label="One more" disabled={qty >= maxQty} onClick={() => setQty((q) => Math.min(maxQty, q + 1))}>
              <Icon name="plus" size={16} />
            </button>
          </div>
          <button ref={mainBtn} type="button" onClick={add} className="relative h-12 min-w-44 flex-1 overflow-hidden rounded bg-graphite px-6 font-medium text-white hover:bg-indigo" data-testid="add-to-cart">
            <AnimatePresence mode="wait" initial={false}>
              <motion.span key={String(added)} className="flex items-center justify-center gap-2" initial={reduce ? false : { y: 14, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -14, opacity: 0 }} transition={{ duration: 0.18 }}>
                {added ? (
                  <>
                    <Icon name="check" size={18} /> Added
                  </>
                ) : (
                  "Add to cart"
                )}
              </motion.span>
            </AnimatePresence>
          </button>
          <button
            type="button"
            onClick={() => {
              store.add(v.sku, qty);
              store.closeDrawer();
              router.push("/checkout");
            }}
            className="h-12 rounded border border-graphite px-5 font-medium hover:border-indigo hover:text-indigo"
          >
            Buy now
          </button>
          <button type="button" onClick={() => store.toggleWish(slug)} aria-pressed={store.wishlist.includes(slug)} className="grid h-12 w-12 place-items-center rounded border border-rule bg-sheet" aria-label={store.wishlist.includes(slug) ? "Remove from wishlist" : "Save to wishlist"}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill={store.ready && store.wishlist.includes(slug) ? "#E0A228" : "none"} stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
              <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" />
            </svg>
          </button>
        </div>
      ) : (
        <div className="mt-5">
          <p className="mb-3 text-sm">Leave your number and we will call you when it is back.</p>
          <LeadForm topic="back-in-stock" context={`${name} (${v.sku})`} showMessage={false} submitLabel="Notify me" compact />
        </div>
      )}

      {kind !== "stock" && (
        <div className="mt-5 border-t border-rule pt-4 text-sm">
          <button type="button" className="flex items-center gap-2 font-medium text-indigo" aria-expanded={custom} onClick={() => setCustom((c) => !c)}>
            <Icon name="ruler" size={18} /> Need a different size, wood or fabric?
          </button>
          {custom && (
            <div className="mt-3">
              <p className="mb-3 text-graphite-2">Our workshop builds this design to your measurements. Tell us the size; we confirm the price by phone before you pay anything.</p>
              <LeadForm topic="custom-size" context={`${name} (${v.sku}).`} messageLabel="Size and finish you need" messagePlaceholder="e.g. 70 in wide, walnut finish, headboard 48 in high" submitLabel="Ask for a quote" compact />
            </div>
          )}
        </div>
      )}

      <ul className="mt-6 grid gap-2 text-sm text-graphite-2">
        <li className="flex gap-2">
          <Icon name="truck" size={18} className="shrink-0 text-indigo" /> Free delivery and installation by our own fitters in Kanpur, Lucknow and nearby districts.
        </li>
        <li className="flex gap-2">
          <Icon name="shield" size={18} className="shrink-0 text-indigo" /> {warrantyMonths >= 12 ? `${Math.round(warrantyMonths / 12)}-year` : `${warrantyMonths}-month`} warranty against manufacturing defects.
        </li>
        <li className="flex gap-2">
          <Icon name="tools" size={18} className="shrink-0 text-indigo" /> Report damage within 7 days of delivery for a repair, replacement or refund.
        </li>
      </ul>

      <AnimatePresence>
        {showBar && status !== "out_of_stock" && (
          <motion.div
            className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-3 border-t border-rule bg-sheet/95 px-4 py-3 backdrop-blur lg:hidden"
            initial={reduce ? false : { y: 80 }}
            animate={{ y: 0 }}
            exit={{ y: 80 }}
            transition={{ duration: 0.22 }}
          >
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm">{name}</p>
              <p className="num font-semibold">{formatINR(v.price)}</p>
            </div>
            <button type="button" onClick={add} className="h-11 rounded bg-graphite px-5 font-medium text-white">
              {added ? "Added" : "Add to cart"}
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function PincodeCheck({ madeToOrder, leadDays, productName }: { madeToOrder: boolean; leadDays: number; productName: string }) {
  const [pin, setPin] = useState("");
  const [res, setRes] = useState<null | { ok: boolean; reason?: string; dateLabel?: string; zone?: { area: string } }>(null);
  const [busy, setBusy] = useState(false);
  const check = async (p: string) => {
    if (!/^\d{6}$/.test(p)) {
      setRes({ ok: false, reason: "invalid" });
      return;
    }
    setBusy(true);
    try {
      const r = await fetch(`/api/pincode?pin=${p}&lead=${leadDays}&mto=${madeToOrder ? 1 : 0}`);
      setRes(await r.json());
      try {
        localStorage.setItem("dk_pin", p);
      } catch {}
    } finally {
      setBusy(false);
    }
  };
  useEffect(() => {
    let saved = "";
    try {
      saved = localStorage.getItem("dk_pin") ?? "";
    } catch {}
    if (/^\d{6}$/.test(saved)) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- restore the shopper's pincode
      setPin(saved);
      void check(saved);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [madeToOrder]);
  return (
    <div className="mt-3 border-t border-rule-2 pt-3">
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          void check(pin);
        }}
      >
        <label htmlFor="pin" className="sr-only">
          Delivery pincode
        </label>
        <input id="pin" value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))} inputMode="numeric" autoComplete="postal-code" placeholder="Delivery pincode" className="num h-10 w-40 rounded border border-rule bg-white px-3" data-testid="pincode" />
        <button type="submit" className="h-10 rounded border border-graphite px-4 text-sm font-medium hover:border-indigo hover:text-indigo" disabled={busy}>
          {busy ? "Checking…" : "Check"}
        </button>
      </form>
      {res && (
        <div className="mt-2" data-testid="pincode-result">
          {res.ok ? (
            <p className="text-ok">
              Delivered and installed by <span className="font-medium">{res.dateLabel}</span> in {res.zone?.area}. Free.
            </p>
          ) : res.reason === "invalid" ? (
            <p className="text-danger">Enter a 6-digit pincode.</p>
          ) : (
            <div>
              <p className="text-danger">We do not deliver to {pin} yet.</p>
              <p className="mt-1 text-graphite-2">We are growing beyond Kanpur and Lucknow. Leave your number and we will tell you when we can deliver, or pick up from the godown.</p>
              <div className="mt-2">
                <LeadForm topic="not-serviceable" context={`Pincode ${pin}, ${productName}.`} showMessage={false} submitLabel="Tell me" compact />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
