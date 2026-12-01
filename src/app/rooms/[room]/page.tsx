import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCatalog } from "@/lib/catalog";
import { formatINR } from "@/lib/money";
import { ROOMS, roomPieces } from "@/lib/rooms";
import { RoomScene } from "@/components/RoomScene";
import { Parallax } from "@/components/Reveal";
import { ProductCard } from "@/components/ProductCard";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { AddAllButton } from "@/components/AddAllButton";

export const revalidate = 600;

export function generateStaticParams() {
  return ROOMS.map((r) => ({ room: r.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ room: string }> }): Promise<Metadata> {
  const { room } = await params;
  const r = ROOMS.find((x) => x.slug === room);
  if (!r) return {};
  return { title: r.title, description: `${r.blurb} ${r.intro.split(".")[0]}.`, alternates: { canonical: `/rooms/${r.slug}` } };
}

export default async function RoomPage({ params }: { params: Promise<{ room: string }> }) {
  const { room } = await params;
  const r = ROOMS.find((x) => x.slug === room);
  if (!r) notFound();
  const { products } = await getCatalog();
  const items = roomPieces(r, products);
  const total = items.reduce((a, x) => a + x.variant.price, 0);
  return (
    <div className="mx-auto max-w-[1320px] px-4 pt-6 pb-10 md:px-6">
      <Breadcrumbs items={[{ name: "Home", path: "/" }, { name: "Room ideas", path: "/rooms" }, { name: r.title, path: `/rooms/${r.slug}` }]} />
      <h1 className="mt-4 font-display text-[2.4rem] leading-none font-bold sm:text-5xl" style={{ fontStretch: "80%" }}>
        {r.title}{" "}
        <span lang="hi" className="align-middle font-deva text-xl font-normal text-muted">
          {r.hindi}
        </span>
      </h1>
      <Parallax className="mt-8 overflow-hidden border border-rule">
        <RoomScene items={items} wall={r.wall} floor={r.floor} label={`Drawing: ${r.title}, with ${items.map((i) => i.product.name).join(", ")}`} className="aspect-[16/8] w-full" />
      </Parallax>
      <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_320px]">
        <div>
          <p className="max-w-[66ch] text-lg text-graphite-2">{r.intro}</p>
          <h2 className="mt-10 font-display text-2xl font-semibold">Shop this room</h2>
          <ul className="mt-5 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
            {items.map((it) => (
              <li key={it.product.slug}>
                <ProductCard p={it.product} sku={it.variant.sku} />
              </li>
            ))}
          </ul>
        </div>
        <aside className="h-fit border border-rule bg-sheet p-5 lg:sticky lg:top-24">
          <p className="text-sm text-muted">The whole room</p>
          <p className="num font-display text-3xl font-semibold">{formatINR(total)}</p>
          <p className="text-sm text-muted">{items.length} pieces, GST included, free delivery and fitting</p>
          <AddAllButton skus={items.map((i) => i.variant.sku)} />
          <h2 className="mt-6 text-sm font-semibold">Before you buy</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-graphite-2">
            {r.tips.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
          <Link href="/planner" className="mt-5 inline-block text-sm text-indigo underline">
            Check it against your room size
          </Link>
        </aside>
      </div>
    </div>
  );
}
