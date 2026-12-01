"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type A = { name: string; phone: string; email?: string; address?: string; city?: string; pincode?: string } | null;

export function AccountForm({ account }: { account: A }) {
  const router = useRouter();
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const input = "h-11 rounded border border-rule bg-white px-3 text-base";
  return (
    <form
      className="grid gap-3 sm:grid-cols-2"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        const fd = new FormData(e.currentTarget);
        const r = await fetch("/api/account", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(Object.fromEntries(fd)) });
        setBusy(false);
        if (r.ok) {
          setErr(null);
          router.refresh();
        } else setErr(((await r.json().catch(() => null)) as { error?: { message: string } } | null)?.error?.message ?? "Could not save.");
      }}
    >
      <label className="grid gap-1 text-sm">
        Name
        <input name="name" required defaultValue={account?.name} autoComplete="name" className={input} />
      </label>
      <label className="grid gap-1 text-sm">
        Mobile number
        <input name="phone" required defaultValue={account?.phone} inputMode="tel" autoComplete="tel" className={input} />
      </label>
      <label className="grid gap-1 text-sm sm:col-span-2">
        Email (optional)
        <input name="email" type="email" defaultValue={account?.email} autoComplete="email" className={input} />
      </label>
      <label className="grid gap-1 text-sm sm:col-span-2">
        Address (optional)
        <input name="address" defaultValue={account?.address} autoComplete="street-address" className={input} />
      </label>
      <label className="grid gap-1 text-sm">
        City
        <input name="city" defaultValue={account?.city} autoComplete="address-level2" className={input} />
      </label>
      <label className="grid gap-1 text-sm">
        Pincode
        <input name="pincode" defaultValue={account?.pincode} inputMode="numeric" autoComplete="postal-code" className={input} />
      </label>
      {err && (
        <p role="alert" className="text-sm text-danger sm:col-span-2">
          {err}
        </p>
      )}
      <div className="flex gap-3 sm:col-span-2">
        <button disabled={busy} className="h-11 rounded bg-graphite px-5 font-medium text-white disabled:opacity-60">
          {account ? "Save changes" : "Remember me"}
        </button>
        {account && (
          <button
            type="button"
            className="h-11 rounded border border-rule px-5"
            onClick={async () => {
              await fetch("/api/account", { method: "DELETE" });
              router.refresh();
            }}
          >
            Forget me on this device
          </button>
        )}
      </div>
    </form>
  );
}
