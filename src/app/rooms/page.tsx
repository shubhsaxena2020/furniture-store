import type { Metadata } from "next";
import Link from "next/link";
import { getCatalog } from "@/lib/catalog";
import { formatINR } from "@/lib/money";
import { ROOMS, roomPieces } from "@/lib/rooms";
import { RoomScene } from "@/components/RoomScene";
import { Breadcrumbs } from "@/components/Breadcrumbs";

export const revalidate = 600;
export const metadata: Metadata = {
  title: "Room ideas: living rooms, bedrooms, dining and kids' rooms",
  description: "Rooms drawn to scale with real pieces from our catalogue, with sizes, walking space and the total price.",
  alternates: { canonical: "/rooms" },
};

export default async function RoomsPage() {
  const { products } = await getCatalog();
  return (
    <div className="mx-auto max-w-[1320px] px-4 pt-6 pb-10 md:px-6">
      <Breadcrumbs items={[{ name: "Home", path: "/" }, { name: "Room ideas", path: "/rooms" }]} />
      <h1 className="mt-4 font-display text-[2.4rem] leading-none font-bold sm:text-5xl" style={{ fontStretch: "80%" }}>
        Room ideas, drawn to scale
      </h1>
      <p className="mt-3 max-w-[62ch] text-graphite-2">Every room below uses real pieces at their real sizes, so what you see is what fits. Open one to shop it piece by piece.</p>
      <ul className="mt-10 grid gap-x-8 gap-y-14 md:grid-cols-2">
        {ROOMS.map((r) => {
          const items = roomPieces(r, products);
          return (
            <li key={r.slug}>
              <Link href={`/rooms/${r.slug}`} className="group block">
                <RoomScene items={items} wall={r.wall} floor={r.floor} label={`Drawing: ${r.title}`} className="aspect-[16/9] w-full overflow-hidden border border-rule" />
                <p className="mt-3 flex items-baseline justify-between gap-3">
                  <span className="font-display text-2xl font-semibold group-hover:text-indigo">{r.title}</span>
                  <span lang="hi" className="font-deva text-sm text-muted">
                    {r.hindi}
                  </span>
                </p>
                <p className="text-graphite-2">{r.blurb}</p>
                <p className="num mt-1 text-sm text-muted">
                  {items.length} pieces, {formatINR(items.reduce((a, x) => a + x.variant.price, 0))}
                </p>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
