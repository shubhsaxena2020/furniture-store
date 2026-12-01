import type { Metadata } from "next";
import Link from "next/link";
import { readAccount, readOrders } from "@/lib/session";
import { orderToken } from "@/lib/sign";
import { formatINR } from "@/lib/money";
import { AccountForm } from "@/components/AccountForm";

export const metadata: Metadata = { title: "Your account", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const [account, orders] = await Promise.all([readAccount(), readOrders()]);
  return (
    <div className="mx-auto max-w-3xl px-4 pt-8 pb-10 md:px-6">
      <h1 className="font-display text-4xl font-bold" style={{ fontStretch: "80%" }}>
        {account ? `Hello, ${account.name.split(" ")[0]}` : "Your account"}
      </h1>
      <p className="mt-2 max-w-[60ch] text-graphite-2">
        No password and no OTP: we remember your name, number and address on this device only, to fill in checkout for you. You can also check out as a guest.
      </p>
      <section className="mt-8 border border-rule bg-sheet p-5" aria-labelledby="details">
        <h2 id="details" className="mb-4 font-display text-xl font-semibold">
          {account ? "Your details" : "Remember me on this device"}
        </h2>
        <AccountForm account={account} />
      </section>
      <section className="mt-10" aria-labelledby="orders">
        <h2 id="orders" className="font-display text-xl font-semibold">
          Orders from this device
        </h2>
        {orders.length ? (
          <ul className="mt-3 divide-y divide-rule border-y border-rule">
            {orders.map((o) => (
              <li key={o.id}>
                <Link href={`/order/${o.id}?t=${orderToken(o.id)}`} className="flex justify-between gap-2 py-3 hover:text-indigo">
                  <span className="num">{o.number}</span>
                  <span className="num text-sm">
                    {o.date}, {formatINR(o.total)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-graphite-2">None yet.</p>
        )}
      </section>
      <p className="mt-8 flex gap-4 text-sm">
        <Link href="/wishlist" className="text-indigo underline">
          Wishlist
        </Link>
        <Link href="/compare" className="text-indigo underline">
          Compare
        </Link>
      </p>
    </div>
  );
}
