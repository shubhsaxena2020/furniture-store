import type { Metadata } from "next";
import Link from "next/link";
import { readOrders } from "@/lib/session";
import { orderToken } from "@/lib/sign";
import { formatINR } from "@/lib/money";
import { SITE } from "@/lib/site";

export const metadata: Metadata = { title: "Track an order", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function TrackPage() {
  const orders = await readOrders();
  return (
    <div className="mx-auto max-w-3xl px-4 pt-8 pb-10 md:px-6">
      <h1 className="font-display text-4xl font-bold" style={{ fontStretch: "80%" }}>
        Track an order
      </h1>
      {orders.length ? (
        <>
          <p className="mt-2 text-graphite-2">Orders placed from this device.</p>
          <ul className="mt-6 divide-y divide-rule border-y border-rule" data-testid="my-orders">
            {orders.map((o) => (
              <li key={o.id}>
                <Link href={`/order/${o.id}?t=${orderToken(o.id)}`} className="flex flex-wrap items-baseline justify-between gap-2 py-4 hover:text-indigo">
                  <span>
                    <span className="num font-medium">{o.number}</span> <span className="text-sm text-muted">({o.ref})</span>
                  </span>
                  <span className="num text-sm">
                    {o.date}, {formatINR(o.total)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="mt-3 text-graphite-2">No orders on this device yet. Your confirmation (WhatsApp or email) has a private tracking link.</p>
      )}
      <p className="mt-8 text-sm text-graphite-2">
        Ordered on another phone, or at the showroom? Call {SITE.phone} with your order number, or{" "}
        <a className="text-indigo underline" href={`https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent("Hi, I want to track my order: ")}`}>
          WhatsApp us
        </a>
        .
      </p>
    </div>
  );
}
