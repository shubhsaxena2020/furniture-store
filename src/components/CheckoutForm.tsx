"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { applyShortfallClient } from "./shortfall";
import { formatINR } from "@/lib/money";
import { paymentOptions, type PayMode } from "@/lib/cart";
import type { PricedCartView } from "@/lib/cart-server";
import { Totals, usePricedCart } from "./CartView";
import { useStore } from "./store-provider";

type FieldProblem = { id: string; label: string; message: string };

/** The visible label text of a form control, without nested controls or any "(optional...)" hint. */
function labelOf(el: HTMLInputElement | HTMLTextAreaElement): string {
  const lab = el.labels?.[0];
  const text = lab ? [...lab.childNodes].filter((n) => n.nodeType === Node.TEXT_NODE).map((n) => n.textContent).join(" ") : "";
  return text.replace(/\s*\(.*?\)\s*/g, " ").replace(/\s+/g, " ").trim() || el.name;
}

/** Every control that fails its native constraints (required, pattern, minlength, type=email), in page order. */
function findProblems(form: HTMLFormElement): FieldProblem[] {
  const out: FieldProblem[] = [];
  for (const el of form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("input, textarea")) {
    if (el.validity.valid || !el.id) continue;
    const label = labelOf(el);
    const v = el.validity;
    const message = v.valueMissing ? "is required" : v.tooShort ? `needs at least ${el.minLength} characters` : v.typeMismatch ? "is not valid" : el.title ? `is not valid (${el.title})` : "is not valid";
    out.push({ id: el.id, label, message });
  }
  return out;
}

type Prefill = { name?: string; phone?: string; email?: string; address?: string; city?: string; pincode?: string; gstin?: string } | null;

const PAY_LABEL: Record<PayMode, { title: string; body: string }> = {
  upi: { title: "Pay the full amount by UPI", body: "Scan the QR or open your UPI app. Test mode: no real money moves." },
  cod: { title: "Pay on delivery", body: "Pay by cash or UPI when our team delivers. Nothing to pay now." },
  advance: { title: "Pay an advance now, the rest before delivery", body: "30% (at least ₹5,000) starts your made-to-order piece in the workshop." },
};

export function CheckoutForm({ initial, prefill }: { initial: PricedCartView | null; prefill: Prefill }) {
  const store = useStore();
  const router = useRouter();
  const { priced, loading } = usePricedCart(initial);
  const [f, setF] = useState({
    name: prefill?.name ?? "",
    phone: prefill?.phone ?? "",
    email: prefill?.email ?? "",
    address: prefill?.address ?? "",
    city: prefill?.city ?? "Kanpur",
    pincode: prefill?.pincode ?? "",
    gstin: prefill?.gstin ?? "",
    instructions: "",
    consentWhatsapp: false,
    saveDetails: !!prefill,
  });
  const [pay, setPay] = useState<PayMode | null>(null);
  const [pin, setPin] = useState<null | { ok: boolean; reason?: string; dateLabel?: string; zone?: { area: string } }>(null);
  const [state, setState] = useState<{ busy: boolean; error?: string; field?: string }>({ busy: false });
  const [problems, setProblems] = useState<FieldProblem[]>([]);
  const placed = useRef(false);
  const beaconSent = useRef(false);

  const set = (k: keyof typeof f, v: string | boolean) => setF((x) => ({ ...x, [k]: v }));
  const opts = priced ? paymentOptions(priced) : [];
  const mode = pay && opts.find((o) => o.mode === pay)?.allowed ? pay : (opts.find((o) => o.allowed)?.mode ?? null);

  useEffect(() => {
    if (!/^\d{6}$/.test(f.pincode)) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- clear the check while the pincode is incomplete
      setPin(null);
      return;
    }
    const mto = priced?.hasMadeToOrder ? 1 : 0;
    const lead = Math.max(0, ...(priced?.lines.filter((l) => l.madeToOrder).map((l) => l.leadDays) ?? [0]));
    const ctl = new AbortController();
    fetch(`/api/pincode?pin=${f.pincode}&mto=${mto}&lead=${lead}`, { signal: ctl.signal })
      .then((r) => r.json())
      .then(setPin)
      .catch(() => {});
    return () => ctl.abort();
  }, [f.pincode, priced?.hasMadeToOrder, priced?.lines]);

  // Abandoned-checkout reminder: only with a valid mobile AND the WhatsApp consent ticked.
  useEffect(() => {
    const send = () => {
      if (placed.current || beaconSent.current || !f.consentWhatsapp || f.name.trim().length < 2 || !/^[6-9]\d{9}$/.test(f.phone.replace(/\D/g, "").slice(-10))) return;
      if (document.visibilityState !== "hidden") return;
      beaconSent.current = true;
      navigator.sendBeacon?.("/api/abandoned", new Blob([JSON.stringify({ name: f.name, phone: f.phone, consent: true })], { type: "text/plain" }));
    };
    document.addEventListener("visibilitychange", send);
    window.addEventListener("pagehide", send);
    return () => {
      document.removeEventListener("visibilitychange", send);
      window.removeEventListener("pagehide", send);
    };
  }, [f.consentWhatsapp, f.name, f.phone]);

  if (!priced || priced.lines.length === 0)
    return (
      <div className="border border-dashed border-rule p-10 text-center" data-testid="checkout-empty">
        <p className="font-display text-2xl font-semibold">Your cart is empty</p>
        <Link href="/" className="mt-4 inline-block text-indigo underline">
          Continue shopping
        </Link>
      </div>
    );

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mode) return;
    const found = findProblems(e.currentTarget as HTMLFormElement);
    setProblems(found);
    if (found.length) {
      document.getElementById(found[0].id)?.focus();
      return;
    }
    setState({ busy: true });
    const res = await fetch("/api/checkout", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...f, payMode: mode, cart: store.cart }),
    }).catch(() => null);
    const j = (await res?.json().catch(() => null)) as { orderId?: string; token?: string; payMode?: PayMode; error?: { code: string; message: string; details?: { items?: { sku: string; available: number }[] } } } | null;
    if (res && res.ok && j?.orderId) {
      placed.current = true;
      store.clear();
      router.push(`/order/${j.orderId}?t=${j.token}${j.payMode !== "cod" ? `&pay=${j.payMode}` : ""}`);
      return;
    }
    if (j?.error?.code === "out_of_stock" && j.error.details?.items) {
      store.replace(applyShortfallClient(store.cart, j.error.details.items));
      setState({ busy: false, error: "Some items sold out while you were checking out. We have updated your cart to what is left; check it and place the order again." });
      return;
    }
    setState({ busy: false, error: j?.error?.message ?? "We could not reach our order desk. Check your connection and try again; you will not be charged twice." });
  };

  // Once the summary is showing, keep it in step with what the shopper fixes.
  const refresh = (e: React.FormEvent<HTMLFormElement>) => {
    if (problems.length) setProblems(findProblems(e.currentTarget));
  };
  const bad = (id: string) => (problems.some((p) => p.id === id) ? true : undefined);
  const input = "h-11 w-full rounded border border-rule bg-white px-3 text-base focus:border-indigo focus:outline-none";
  return (
    <form onSubmit={submit} onInput={refresh} className="grid gap-10 lg:grid-cols-[1fr_400px]" noValidate data-testid="checkout-form">
      <div aria-live="polite" className="lg:col-span-2 empty:hidden" data-testid="checkout-problems">
        {problems.length > 0 && (
          <div className="rounded border border-danger/40 bg-[#f7e5e3] p-4 text-sm text-danger">
            <h2 className="font-medium">{problems.length === 1 ? "1 detail needs fixing before we can place the order" : `${problems.length} details need fixing before we can place the order`}</h2>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              {problems.map((p) => (
                <li key={p.id}>
                  <a
                    href={`#${p.id}`}
                    className="underline"
                    onClick={(e) => {
                      e.preventDefault();
                      document.getElementById(p.id)?.focus();
                    }}
                  >
                    {p.label} {p.message}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
      <div className="space-y-10">
        <fieldset className="grid gap-4 sm:grid-cols-2">
          <legend className="mb-3 font-display text-2xl font-semibold">Contact</legend>
          <label className="grid gap-1 text-sm">
            Full name
            <input className={input} required minLength={2} maxLength={80} autoComplete="name" value={f.name} onChange={(e) => set("name", e.target.value)} id="co-name" aria-invalid={bad("co-name")} name="name" />
          </label>
          <label className="grid gap-1 text-sm">
            Mobile number
            <input className={input} required inputMode="tel" autoComplete="tel" pattern="(\+?91[ \-]?)?[6-9][0-9 ]{9,11}" title="10-digit Indian mobile number" value={f.phone} onChange={(e) => set("phone", e.target.value)} id="co-phone" aria-invalid={bad("co-phone")} name="phone" />
          </label>
          <label className="grid gap-1 text-sm sm:col-span-2">
            Email (optional, for the invoice)
            <input className={input} type="email" autoComplete="email" value={f.email} onChange={(e) => set("email", e.target.value)} id="co-email" aria-invalid={bad("co-email")} name="email" />
          </label>
          <label className="flex items-start gap-2 text-sm sm:col-span-2">
            <input type="checkbox" className="mt-1 size-4 accent-indigo" checked={f.consentWhatsapp} onChange={(e) => set("consentWhatsapp", e.target.checked)} name="consentWhatsapp" />
            <span>Send me order updates on WhatsApp, and one reminder if I leave without finishing this order.</span>
          </label>
        </fieldset>

        <fieldset className="grid gap-4 sm:grid-cols-2">
          <legend className="mb-3 font-display text-2xl font-semibold">Delivery</legend>
          <label className="grid gap-1 text-sm sm:col-span-2">
            Address (house, street, area)
            <textarea className={`${input} h-auto py-2`} rows={2} required minLength={8} maxLength={240} autoComplete="street-address" value={f.address} onChange={(e) => set("address", e.target.value)} id="co-address" aria-invalid={bad("co-address")} name="address" />
          </label>
          <label className="grid gap-1 text-sm">
            City
            <input className={input} required autoComplete="address-level2" value={f.city} onChange={(e) => set("city", e.target.value)} id="co-city" aria-invalid={bad("co-city")} name="city" />
          </label>
          <label className="grid gap-1 text-sm">
            Pincode
            <input className={`${input} num`} required inputMode="numeric" pattern="[1-9][0-9]{5}" autoComplete="postal-code" value={f.pincode} onChange={(e) => set("pincode", e.target.value.replace(/\D/g, "").slice(0, 6))} id="co-pincode" aria-invalid={bad("co-pincode")} name="pincode" data-testid="checkout-pincode" />
          </label>
          <p className="text-sm sm:col-span-2" aria-live="polite" data-testid="checkout-delivery">
            {pin?.ok && (
              <span className="text-ok">
                Delivery and installation by <strong>{pin.dateLabel}</strong> in {pin.zone?.area}. Free.
              </span>
            )}
            {pin && !pin.ok && pin.reason === "not_served" && (
              <span className="text-danger">
                We do not deliver to this pincode yet.{" "}
                <Link href="/contact" className="underline">
                  Leave your number
                </Link>{" "}
                and we will call you.
              </span>
            )}
          </p>
          <label className="grid gap-1 text-sm">
            GSTIN (optional, for business purchases)
            <input className={`${input} uppercase`} maxLength={15} value={f.gstin} onChange={(e) => set("gstin", e.target.value.toUpperCase())} name="gstin" />
          </label>
          <label className="grid gap-1 text-sm">
            Note for the delivery team (optional)
            <input className={input} maxLength={200} placeholder="e.g. 3rd floor, no lift" value={f.instructions} onChange={(e) => set("instructions", e.target.value)} name="instructions" />
          </label>
        </fieldset>

        <fieldset>
          <legend className="mb-3 font-display text-2xl font-semibold">Payment</legend>
          <p className="mb-3 rounded border border-marigold/60 bg-[#fbf1dc] px-3 py-2 text-sm text-marigold-ink" data-testid="sandbox-note">
            Test mode. This demo store has no payment gateway account; online payments are simulated (SANDBOX) and no money is taken.
          </p>
          <div className="grid gap-2" role="radiogroup" aria-label="Payment option">
            {opts.map((o) => (
              <label key={o.mode} className={`flex items-start gap-3 rounded border p-4 ${!o.allowed ? "cursor-not-allowed opacity-55" : "cursor-pointer"} ${mode === o.mode ? "border-indigo bg-indigo-wash" : "border-rule bg-sheet"}`}>
                <input type="radio" name="pay" className="mt-1 accent-indigo" value={o.mode} checked={mode === o.mode} disabled={!o.allowed} onChange={() => setPay(o.mode)} data-testid={`pay-${o.mode}`} />
                <span className="flex-1">
                  <span className="flex flex-wrap justify-between gap-2 font-medium">
                    {PAY_LABEL[o.mode].title}
                    <span className="num">{o.payNow ? `${formatINR(o.payNow)} now` : "₹0 now"}</span>
                  </span>
                  <span className="block text-sm text-graphite-2">{o.allowed ? PAY_LABEL[o.mode].body : o.why}</span>
                </span>
              </label>
            ))}
          </div>
          <p className="mt-3 text-sm text-muted">Cards, net banking and EMI: at the Mall Road showroom, or call us after ordering.</p>
        </fieldset>
      </div>

      <aside className="h-fit border border-rule bg-sheet p-5 lg:sticky lg:top-24" aria-label="Order summary">
        <h2 className="mb-4 font-display text-xl font-semibold">Your order</h2>
        <ul className="mb-4 space-y-3 text-sm">
          {priced.lines.map((l) => (
            <li key={l.sku} className="flex gap-3">
              <span className="art drafting block size-14 shrink-0 border border-rule-2">
                <svg viewBox={l.art.viewBox} aria-hidden="true" dangerouslySetInnerHTML={{ __html: l.art.svg }} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block">{l.name}</span>
                <span className="block text-muted">
                  {l.variantName !== "Standard" ? `${l.variantName}, ` : ""}qty {l.qty}
                  {l.madeToOrder ? `, made to order (~${l.leadDays} days)` : ""}
                </span>
                {l.short && <span className="block text-danger">Only {l.available} left</span>}
              </span>
              <span className="num">{formatINR(l.lineTotal)}</span>
            </li>
          ))}
        </ul>
        <Totals priced={priced} />
        <label className="mt-4 flex items-start gap-2 text-sm">
          <input type="checkbox" className="mt-1 size-4 accent-indigo" checked={f.saveDetails} onChange={(e) => set("saveDetails", e.target.checked)} />
          <span>Remember my details on this device</span>
        </label>
        {state.error && (
          <p role="alert" className="mt-4 rounded border border-danger/40 bg-[#f7e5e3] p-3 text-sm text-danger" data-testid="checkout-error">
            {state.error}
          </p>
        )}
        <button type="submit" disabled={state.busy || !mode || priced.hasShort || loading || (pin !== null && !pin.ok)} className="mt-5 h-12 w-full rounded bg-graphite font-medium text-white hover:bg-indigo disabled:opacity-50" data-testid="place-order">
          {state.busy ? "Placing your order…" : mode === "cod" ? "Place order (pay on delivery)" : mode ? `Place order and pay ${formatINR(opts.find((o) => o.mode === mode)!.payNow)}` : "Place order"}
        </button>
        <p className="mt-3 text-xs text-muted">
          By placing the order you agree to our{" "}
          <Link href="/legal/terms" className="underline">
            terms
          </Link>{" "}
          and{" "}
          <Link href="/legal/returns-refunds" className="underline">
            returns policy
          </Link>
          . Free cancellation before dispatch.
        </p>
      </aside>
    </form>
  );
}
