"use client";

import { useState } from "react";

type Topic = "enquiry" | "custom-size" | "back-in-stock" | "not-serviceable" | "visit" | "instagram";

/** Sends an enquiry to the back office as a lead (POST /api/leads → furniture-ms POST /leads). */
export function LeadForm({
  topic = "enquiry",
  source = "website",
  context = "",
  messageLabel = "What are you looking for?",
  messagePlaceholder = "e.g. a 3-seater in teal velvet for a 10 ft wall",
  submitLabel = "Send enquiry",
  compact,
  showMessage = true,
  budget,
}: {
  topic?: Topic;
  source?: "website" | "instagram";
  context?: string;
  messageLabel?: string;
  messagePlaceholder?: string;
  submitLabel?: string;
  compact?: boolean;
  showMessage?: boolean;
  budget?: number;
}) {
  const [state, setState] = useState<{ status: "idle" | "sending" | "done" | "error"; message?: string }>({ status: "idle" });
  if (state.status === "done")
    return (
      <p role="status" className="rounded border border-ok/40 bg-[#e6efe6] p-4 text-sm text-ok" data-testid="lead-done">
        {state.message}
      </p>
    );
  return (
    <form
      className={`grid gap-3 ${compact ? "" : "sm:grid-cols-2"}`}
      onSubmit={async (e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        setState({ status: "sending" });
        const msg = [context, String(fd.get("message") ?? "")].filter(Boolean).join(" ").slice(0, 160);
        const res = await fetch("/api/leads", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ name: fd.get("name"), phone: fd.get("phone"), source, topic, message: msg, budget, website: fd.get("website") ?? "" }),
        }).catch(() => null);
        const j = (await res?.json().catch(() => null)) as { ok?: boolean; existing?: boolean; error?: { message: string } } | null;
        if (res?.ok && j?.ok)
          setState({ status: "done", message: j.existing ? "Thanks. We already have an open enquiry for this number, so we added this to it. Our team will call you within one working day." : "Thanks. Our team will call or WhatsApp you within one working day (10:30–20:30)." });
        else setState({ status: "error", message: j?.error?.message ?? "Could not send. Check your connection and try again." });
      }}
    >
      <label className="grid gap-1 text-sm">
        Your name
        <input name="name" required minLength={2} maxLength={80} autoComplete="name" className="h-11 rounded border border-rule bg-sheet px-3 text-base" />
      </label>
      <label className="grid gap-1 text-sm">
        Mobile number
        <input name="phone" required inputMode="tel" autoComplete="tel" pattern="[0-9 +\(\)\-]{10,16}" placeholder="10-digit mobile" className="h-11 rounded border border-rule bg-sheet px-3 text-base" />
      </label>
      {showMessage && (
        <label className={`grid gap-1 text-sm ${compact ? "" : "sm:col-span-2"}`}>
          {messageLabel}
          <textarea name="message" maxLength={150} rows={3} placeholder={messagePlaceholder} className="rounded border border-rule bg-sheet px-3 py-2 text-base" />
        </label>
      )}
      <label className="hidden" aria-hidden="true">
        Leave this empty
        <input name="website" tabIndex={-1} autoComplete="off" />
      </label>
      <div className={`flex flex-wrap items-center gap-3 ${compact ? "" : "sm:col-span-2"}`}>
        <button type="submit" disabled={state.status === "sending"} className="h-11 rounded bg-graphite px-5 font-medium text-white hover:bg-indigo disabled:opacity-60">
          {state.status === "sending" ? "Sending…" : submitLabel}
        </button>
        <p className="text-xs text-muted">We use your number only to reply to this enquiry.</p>
      </div>
      {state.status === "error" && (
        <p role="alert" className={`text-sm text-danger ${compact ? "" : "sm:col-span-2"}`}>
          {state.message}
        </p>
      )}
    </form>
  );
}
