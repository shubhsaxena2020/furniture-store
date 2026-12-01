import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { fetchOrder, FmsError } from "@/lib/fms";
import { verifyOrderToken } from "@/lib/sign";
import { readAccount } from "@/lib/session";
import { SITE } from "@/lib/site";
import { OrderTracker } from "@/components/OrderTracker";
import type { ApiOrder } from "@/lib/types";

export const metadata: Metadata = { title: "Your order", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function OrderPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ t?: string; pay?: string }> }) {
  const { id } = await params;
  const { t, pay } = await searchParams;
  if (!/^[0-9a-f-]{36}$/.test(id) || !verifyOrderToken(id, t)) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20">
        <h1 className="font-display text-3xl font-bold">We could not open this order</h1>
        <p className="mt-2 text-graphite-2">Order links are private. Open the link from your confirmation, or find the order on this device.</p>
        <Link href="/track" className="mt-5 inline-block rounded bg-graphite px-5 py-3 font-medium text-white">
          My orders
        </Link>
      </div>
    );
  }
  let order: ApiOrder;
  try {
    order = await fetchOrder(id, true);
  } catch (e) {
    if ((e as FmsError).status === 404) notFound();
    return (
      <div className="mx-auto max-w-xl px-4 py-20">
        <h1 className="font-display text-3xl font-bold">Your order is safe, but we cannot show it right now</h1>
        <p className="mt-2 text-graphite-2">Our order desk is not answering. Refresh in a minute or call {SITE.phone}.</p>
      </div>
    );
  }
  const account = await readAccount();
  const link = `${SITE.url}/order/${id}?t=${t}`;
  return (
    <div className="mx-auto max-w-[1100px] px-4 pt-8 pb-10 md:px-6">
      <OrderTracker initial={order} token={t!} payMode={pay === "upi" || pay === "advance" ? pay : null} name={account?.name ?? ""} link={link} />
    </div>
  );
}
