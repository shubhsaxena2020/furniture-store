"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { advanceFor, formatINR } from "@/lib/money";
import { eventFor, messageFor } from "@/lib/notify";
import { SITE, whatsappLink } from "@/lib/site";
import type { ApiOrder } from "@/lib/types";
import { Icon } from "./Icon";

type Intent = { token: string; amount: number; reference: string; upiUri: string; qr: string; expiresAt: number; gatewayLabel: string };

const fmtDate = (d: string | null) => (d ? new Date(`${d.slice(0, 10)}T00:00:00Z`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }) : "");

export function OrderTracker({ initial, token, payMode, name, link }: { initial: ApiOrder; token: string; payMode: "upi" | "advance" | null; name: string; link: string }) {
  const [o, setO] = useState(initial);
  const [intent, setIntent] = useState<Intent | null>(null);
  const [payMsg, setPayMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const reduce = useReducedMotion();

  const refresh = useCallback(async () => {
    const r = await fetch(`/api/orders/${o.id}?t=${token}`, { cache: "no-store" }).catch(() => null);
    if (r?.ok) setO(((await r.json()) as { data: ApiOrder }).data);
  }, [o.id, token]);

  useEffect(() => {
    const id = setInterval(() => document.visibilityState === "visible" && void refresh(), 30_000);
    return () => clearInterval(id);
  }, [refresh]);

  const hasCustom = o.lines.some((l) => l.kind === "custom");
  const advanceDue = Math.max(0, advanceFor(o.totals.total) - o.totals.paid);
  const wantsPay = o.status !== "cancelled" && o.totals.balance > 0 && (payMode === "upi" || (payMode === "advance" && advanceDue > 0));
  const payAmountMode: "upi" | "advance" = payMode === "advance" ? "advance" : "upi";

  const startPay = async () => {
    setBusy(true);
    setPayMsg(null);
    const r = await fetch("/api/pay/intent", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ orderId: o.id, t: token, mode: payAmountMode }) }).catch(() => null);
    const j = (await r?.json().catch(() => null)) as (Intent & { error?: { message: string } }) | null;
    setBusy(false);
    if (r?.ok && j) setIntent(j);
    else setPayMsg({ ok: false, text: j?.error?.message ?? "Could not start the payment. Try again." });
  };
  const finishPay = async (outcome: "success" | "failure") => {
    if (!intent) return;
    setBusy(true);
    const r = await fetch("/api/pay/confirm", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ intent: intent.token, outcome }) }).catch(() => null);
    const j = (await r?.json().catch(() => null)) as { status: string; message?: string; receipt?: string; order?: ApiOrder } | null;
    setBusy(false);
    if (j?.status === "captured" && j.order) {
      setO(j.order);
      setIntent(null);
      setPayMsg({ ok: true, text: `Payment of ${formatINR(intent.amount)} recorded (receipt ${j.receipt}, reference ${intent.reference}). Sandbox: no real money moved.` });
    } else {
      setPayMsg({ ok: false, text: j?.message ?? "The payment did not go through. Nothing was charged." });
      if (j?.status === "failed") setIntent(null);
    }
  };
  const cancel = async () => {
    setBusy(true);
    const r = await fetch(`/api/orders/${o.id}/cancel`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ t: token }) }).catch(() => null);
    const j = (await r?.json().catch(() => null)) as { data?: ApiOrder; error?: { message: string } } | null;
    setBusy(false);
    setConfirmCancel(false);
    if (r?.ok && j?.data) setO(j.data);
    else setPayMsg({ ok: false, text: j?.error?.message ?? "Could not cancel. Call us." });
  };

  const steps = [
    { id: "confirmed", label: "Order confirmed", done: true },
    ...(hasCustom ? [{ id: "in_production", label: "Being made in our workshop", done: ["in_production", "ready", "partly_delivered", "delivered", "closed"].includes(o.status) }] : []),
    { id: "ready", label: "Ready for delivery", done: ["ready", "partly_delivered", "delivered", "closed"].includes(o.status) },
    { id: "scheduled", label: "Delivery scheduled", done: o.deliveries.length > 0 || ["delivered", "closed"].includes(o.status) },
    { id: "delivered", label: "Delivered and installed", done: ["delivered", "closed"].includes(o.status) },
  ];
  const cancelled = o.status === "cancelled";
  const msg = messageFor(eventFor(o), o, name, link);
  const canCancel = !cancelled && !o.invoice && !["delivered", "closed", "partly_delivered"].includes(o.status) && !o.deliveries.some((d) => d.status === "delivered");

  return (
    <div data-testid="order-page">
      <p className="text-sm text-muted">Order {o.external_ref}</p>
      <h1 className="mt-1 font-display text-[2.2rem] leading-tight font-bold sm:text-5xl" style={{ fontStretch: "80%" }}>
        {cancelled ? "This order was cancelled" : o.totals.paid > 0 || !wantsPay ? "Thank you, your order is placed" : "One step left: pay to confirm"}
      </h1>
      <p className="num mt-2 text-graphite-2" data-testid="order-number">
        Order number <strong className="text-graphite">{o.number}</strong>, placed {fmtDate(o.order_date)}
        {o.promised_date && !cancelled ? `, expected by ${fmtDate(o.promised_date)}` : ""}.
      </p>

      {wantsPay && (
        <section className="mt-8 border-2 border-indigo bg-sheet p-5" aria-labelledby="paybox" data-testid="pay-panel">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="paybox" className="font-display text-2xl font-semibold">
              Pay {formatINR(payAmountMode === "advance" ? Math.min(advanceDue, o.totals.balance) : o.totals.balance)} {payAmountMode === "advance" ? "advance " : ""}by UPI
            </h2>
            <span className="rounded-sm bg-marigold px-2 py-0.5 text-xs font-semibold">SANDBOX, test mode</span>
          </div>
          {!intent ? (
            <div className="mt-3">
              <p className="text-sm text-graphite-2">No payment gateway is connected to this demo store. The next step shows a UPI QR built for a placeholder UPI ID, and buttons that simulate the bank&apos;s answer. No real money moves.</p>
              <button type="button" onClick={startPay} disabled={busy} className="mt-4 h-12 rounded bg-graphite px-6 font-medium text-white hover:bg-indigo disabled:opacity-60" data-testid="start-pay">
                {busy ? "Preparing…" : "Show UPI QR"}
              </button>
            </div>
          ) : (
            <div className="mt-4 grid gap-6 sm:grid-cols-[220px_1fr]">
              <div role="img" className="w-[220px] border border-rule bg-white p-2" aria-label="UPI QR code (sandbox)" dangerouslySetInnerHTML={{ __html: intent.qr }} />
              <div className="text-sm">
                <p>
                  Scan with any UPI app, or{" "}
                  <a href={intent.upiUri} className="text-indigo underline">
                    open your UPI app
                  </a>{" "}
                  on this phone.
                </p>
                <p className="num mt-2 text-muted">
                  Pay to {SITE.upiId} (placeholder) · reference {intent.reference}
                </p>
                <p className="mt-3 rounded bg-[#fbf1dc] px-3 py-2 text-marigold-ink">Test mode: the UPI ID is a placeholder and no app will complete this payment. Use the buttons to simulate the bank.</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button type="button" onClick={() => finishPay("success")} disabled={busy} className="h-11 rounded bg-ok px-5 font-medium text-white disabled:opacity-60" data-testid="simulate-success">
                    Simulate successful payment
                  </button>
                  <button type="button" onClick={() => finishPay("failure")} disabled={busy} className="h-11 rounded border border-rule px-5 font-medium disabled:opacity-60">
                    Simulate failure
                  </button>
                </div>
              </div>
            </div>
          )}
        </section>
      )}
      <AnimatePresence>
        {payMsg && (
          <motion.p role="status" initial={reduce ? false : { opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className={`mt-4 rounded border p-3 text-sm ${payMsg.ok ? "border-ok/40 bg-[#e6efe6] text-ok" : "border-danger/40 bg-[#f7e5e3] text-danger"}`} data-testid="pay-message">
            {payMsg.text}
          </motion.p>
        )}
      </AnimatePresence>

      <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_360px]">
        <div>
          <section aria-labelledby="status">
            <div className="flex items-center justify-between gap-3">
              <h2 id="status" className="font-display text-2xl font-semibold">
                Where it is now
              </h2>
              <button type="button" onClick={() => void refresh()} className="text-sm text-indigo underline">
                Refresh
              </button>
            </div>
            {cancelled ? (
              <p className="mt-4 text-danger">Cancelled. Any payment is refunded to the original method within 5–7 working days.</p>
            ) : (
              <ol className="mt-5 space-y-0" data-testid="timeline">
                {steps.map((s, i) => (
                  <li key={s.id} className="relative flex gap-4 pb-6 last:pb-0">
                    {i < steps.length - 1 && <span className={`absolute top-6 left-[11px] h-full w-0.5 ${steps[i + 1].done ? "bg-indigo" : "bg-rule"}`} aria-hidden="true" />}
                    <span className={`relative z-10 grid size-6 shrink-0 place-items-center rounded-full border-2 ${s.done ? "border-indigo bg-indigo text-white" : "border-rule bg-sheet"}`}>{s.done && <Icon name="check" size={14} strokeWidth={2.4} />}</span>
                    <span className={s.done ? "font-medium" : "text-muted"}>{s.label}</span>
                  </li>
                ))}
              </ol>
            )}
            {o.deliveries.length > 0 && (
              <ul className="mt-5 space-y-1 text-sm">
                {o.deliveries.map((d) => (
                  <li key={d.number}>
                    {d.kind === "pickup" ? "Pickup" : "Delivery"} {d.number}: {fmtDate(d.date)} {d.slot ?? ""}, {d.status.replace(/_/g, " ")}
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-4 text-xs text-muted">This page checks with our order desk every 30 seconds while it is open.</p>
          </section>

          <section aria-labelledby="items" className="mt-10">
            <h2 id="items" className="font-display text-2xl font-semibold">
              Items
            </h2>
            <ul className="mt-3 divide-y divide-rule border-y border-rule" data-testid="order-lines">
              {o.lines.map((l, i) => (
                <li key={`${l.sku}-${i}`} className="flex justify-between gap-4 py-3 text-[0.95rem]">
                  <span>
                    {l.description}
                    <span className="block text-sm text-muted">
                      {l.sku} · qty {l.qty} · {l.kind === "custom" ? "made to order" : "from stock"} · GST {l.gst_rate}%
                    </span>
                  </span>
                  <span className="num shrink-0">{formatINR(l.amount)}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <aside className="h-fit space-y-6">
          <dl className="num space-y-1.5 border border-rule bg-sheet p-5 text-[0.95rem]">
            <div className="flex justify-between">
              <dt>Taxable value</dt>
              <dd>{formatINR(o.totals.taxable)}</dd>
            </div>
            <div className="flex justify-between">
              <dt>GST</dt>
              <dd>{formatINR(o.totals.gst)}</dd>
            </div>
            <div className="flex justify-between border-t border-rule pt-2 font-semibold">
              <dt>Total</dt>
              <dd>{formatINR(o.totals.total)}</dd>
            </div>
            <div className="flex justify-between">
              <dt>Paid</dt>
              <dd data-testid="paid">{formatINR(o.totals.paid)}</dd>
            </div>
            <div className="flex justify-between">
              <dt>Balance</dt>
              <dd data-testid="balance">{formatINR(o.totals.balance)}</dd>
            </div>
            {o.invoice && (
              <div className="flex justify-between border-t border-rule pt-2 text-sm">
                <dt>GST invoice</dt>
                <dd>{o.invoice.number}</dd>
              </div>
            )}
          </dl>
          <div className="border border-rule bg-sheet p-5 text-sm">
            <p className="font-medium">Keep this order handy</p>
            <div className="mt-3 grid gap-2">
              <a href={whatsappLink(msg.whatsapp, "")} target="_blank" rel="noopener noreferrer" className="flex h-11 items-center justify-center gap-2 rounded bg-[#1f7a4d] font-medium text-white">
                <Icon name="whatsapp" size={18} /> Send this to my WhatsApp
              </a>
              <a href={`mailto:?subject=${encodeURIComponent(msg.subject)}&body=${encodeURIComponent(msg.body)}`} className="flex h-11 items-center justify-center gap-2 rounded border border-rule font-medium">
                <Icon name="mail" size={18} /> Email it to myself
              </a>
              <a href={whatsappLink(`Hi ${SITE.short}, about my order ${o.number}: `)} target="_blank" rel="noopener noreferrer" className="text-center text-indigo underline">
                Chat with us about this order
              </a>
            </div>
            <p className="mt-3 text-xs text-muted">Email confirmations are switched off on this demo store, so you can send yourself the details instead.</p>
          </div>
          {canCancel && (
            <div className="text-sm">
              {!confirmCancel ? (
                <button type="button" onClick={() => setConfirmCancel(true)} className="text-danger underline" data-testid="cancel-order">
                  Cancel this order
                </button>
              ) : (
                <div className="rounded border border-danger/40 p-3">
                  <p>Cancel order {o.number}? Reserved stock is released and any payment refunded.</p>
                  <div className="mt-2 flex gap-2">
                    <button type="button" onClick={cancel} disabled={busy} className="rounded bg-danger px-4 py-2 text-white" data-testid="confirm-cancel">
                      Yes, cancel
                    </button>
                    <button type="button" onClick={() => setConfirmCancel(false)} className="rounded border border-rule px-4 py-2">
                      Keep it
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
          <Link href="/track" className="block text-sm text-indigo underline">
            All my orders
          </Link>
        </aside>
      </div>
    </div>
  );
}
