"use client";

import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { formatINR } from "@/lib/money";
import { useStore } from "./store-provider";

type Item = { need: string; label: string; slug: string; name: string; sku: string; variant: string; price: number; status: string; size: string; art: { svg: string; viewBox: string } };
type PlanSet = { total: number; floorUse: number; reasons: string[]; plan: { svg: string; viewBox: string }; items: Item[] };
type Res = { engine: string; notes: string[]; sets: PlanSet[] };

const ROOMS = [
  ["bedroom", "Bedroom"],
  ["living", "Living room"],
  ["dining", "Dining room"],
  ["study", "Study / work from home"],
  ["kids", "Kids' room"],
] as const;
const STYLES = [
  ["", "No preference"],
  ["heritage", "Heritage carved"],
  ["classic", "Classic"],
  ["modern", "Modern minimal"],
  ["cosy", "Soft & cosy"],
  ["natural", "Natural cane & jute"],
] as const;

export function Planner() {
  const { addMany } = useStore();
  const reduce = useReducedMotion();
  const [form, setForm] = useState({ room: "bedroom", lengthFt: "12", widthFt: "11", style: "", budget: "100000" });
  const [res, setRes] = useState<Res | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [addedSet, setAddedSet] = useState<number | null>(null);
  const input = "h-11 w-full rounded border border-rule bg-white px-3 text-base";

  const run = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    const r = await fetch("/api/planner", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ room: form.room, lengthFt: Number(form.lengthFt), widthFt: Number(form.widthFt), style: form.style || null, budget: Math.round(Number(form.budget) * 100) }),
    }).catch(() => null);
    const j = (await r?.json().catch(() => null)) as (Res & { error?: { message: string } }) | null;
    setBusy(false);
    if (r?.ok && j) setRes(j);
    else setErr(j?.error?.message ?? "Could not plan right now. Try again.");
  };

  return (
    <div>
      <form onSubmit={run} className="grid gap-4 border border-rule bg-sheet p-5 sm:grid-cols-2 lg:grid-cols-5" data-testid="planner-form">
        <label className="grid gap-1 text-sm lg:col-span-1">
          Room
          <select className={input} value={form.room} onChange={(e) => setForm({ ...form, room: e.target.value })} name="room">
            {ROOMS.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-sm">
          Length (ft)
          <input className={`${input} num`} inputMode="decimal" required value={form.lengthFt} onChange={(e) => setForm({ ...form, lengthFt: e.target.value.replace(/[^\d.]/g, "") })} name="length" />
        </label>
        <label className="grid gap-1 text-sm">
          Width (ft)
          <input className={`${input} num`} inputMode="decimal" required value={form.widthFt} onChange={(e) => setForm({ ...form, widthFt: e.target.value.replace(/[^\d.]/g, "") })} name="width" />
        </label>
        <label className="grid gap-1 text-sm">
          Style
          <select className={input} value={form.style} onChange={(e) => setForm({ ...form, style: e.target.value })} name="style">
            {STYLES.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-sm">
          Budget (₹)
          <input className={`${input} num`} inputMode="numeric" required value={form.budget} onChange={(e) => setForm({ ...form, budget: e.target.value.replace(/\D/g, "") })} name="budget" />
        </label>
        <div className="flex flex-wrap items-center gap-3 sm:col-span-2 lg:col-span-5">
          <button disabled={busy} className="h-12 rounded bg-graphite px-6 font-medium text-white hover:bg-indigo disabled:opacity-60" data-testid="plan-submit">
            {busy ? "Planning…" : "Find furniture that fits"}
          </button>
          <p className="text-sm text-muted">Measure wall to wall. We keep walkways clear: 24 in beside beds, 30 in at the foot, 36 in in front of sofas and around dining tables.</p>
        </div>
      </form>
      {err && (
        <p role="alert" className="mt-4 text-danger">
          {err}
        </p>
      )}
      {res && (
        <div className="mt-8" aria-live="polite" data-testid="planner-results">
          <p className="text-xs text-muted">Answered by: {res.engine}</p>
          {res.notes.map((n) => (
            <p key={n} className="mt-3 rounded border border-marigold/60 bg-[#fbf1dc] p-3 text-sm text-marigold-ink">
              {n}
            </p>
          ))}
          <AnimatePresence mode="popLayout">
            {res.sets.map((s, i) => (
              <motion.section
                key={`${i}-${s.items.map((x) => x.sku).join()}`}
                initial={reduce ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: reduce ? 0 : i * 0.08 }}
                className="mt-8 grid gap-6 border-t border-rule pt-8 lg:grid-cols-[1fr_1.2fr]"
                aria-label={`Option ${i + 1}`}
              >
                <div className="art border border-rule bg-sheet p-3">
                  <svg viewBox={s.plan.viewBox} role="img" aria-label={`Floor plan for option ${i + 1}`} dangerouslySetInnerHTML={{ __html: s.plan.svg }} />
                </div>
                <div>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h2 className="font-display text-2xl font-semibold">Option {i + 1}</h2>
                    <p className="num font-display text-2xl font-semibold">{formatINR(s.total)}</p>
                  </div>
                  <ul className="mt-1 space-y-0.5 text-sm text-graphite-2">
                    {s.reasons.map((r) => (
                      <li key={r}>{r}</li>
                    ))}
                  </ul>
                  <ul className="mt-4 divide-y divide-rule-2 border-y border-rule">
                    {s.items.map((it) => (
                      <li key={it.sku + it.need} className="flex items-center gap-3 py-2.5">
                        <span className="art drafting block h-12 w-16 shrink-0 border border-rule-2">
                          <svg viewBox={it.art.viewBox} aria-hidden="true" dangerouslySetInnerHTML={{ __html: it.art.svg }} />
                        </span>
                        <span className="min-w-0 flex-1 text-sm">
                          <span className="text-muted">{it.label}: </span>
                          <Link href={`/p/${it.slug}?v=${it.sku}`} className="font-medium hover:text-indigo">
                            {it.name}
                          </Link>
                          {it.variant !== "Standard" && <span className="text-muted">, {it.variant}</span>}
                          <span className="block text-xs text-muted">
                            {it.size}
                            {it.status === "made_to_order" ? ", made to order" : ", ready to ship"}
                          </span>
                        </span>
                        <span className="num text-sm">{formatINR(it.price)}</span>
                      </li>
                    ))}
                  </ul>
                  <button
                    type="button"
                    className="mt-4 h-11 rounded border border-graphite px-5 font-medium hover:border-indigo hover:text-indigo"
                    onClick={() => {
                      addMany(s.items.map((it) => it.sku));
                      setAddedSet(i);
                    }}
                  >
                    {addedSet === i ? "Added to cart" : "Add all to cart"}
                  </button>
                </div>
              </motion.section>
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
