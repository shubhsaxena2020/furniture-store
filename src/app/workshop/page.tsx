import type { Metadata } from "next";
import Link from "next/link";
import { getCatalog } from "@/lib/catalog";
import { pickVariant } from "@/lib/catalog-model";
import { ArtImg } from "@/components/ArtImg";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { ScrollProgressLine } from "@/components/Reveal";

export const revalidate = 3600;
export const metadata: Metadata = {
  title: "How made-to-order furniture is built in our Panki workshop",
  description: "From drawing to delivery: the eight stages every made-to-order bed, wardrobe and sofa goes through at the Darukala workshop in Panki, Kanpur, in 14 to 20 days.",
  alternates: { canonical: "/workshop" },
};

const STAGES = [
  ["Design", "Our designer draws the piece to your wall and ceiling, with the wood, finish and fabric you chose. You approve the drawing before any wood is cut.", "1 day"],
  ["Cutting", "Seasoned sheesham, mango or teak is cut to the drawing; ply and boards for wardrobes are cut on the panel saw.", "1–2 days"],
  ["Frame", "The carcass or frame is assembled and checked for square.", "2 days"],
  ["Joinery", "Mortise-and-tenon and dowel joints are glued and clamped overnight.", "2 days"],
  ["Sanding", "Three grades of sanding; edges and carving are finished by hand.", "1–2 days"],
  ["Polish", "Seven coats of PU, rubbed down between coats, in a dust-free booth.", "3–4 days"],
  ["Upholstery", "Foam, fabric and buttons for sofas, chairs and upholstered headboards.", "2 days"],
  ["Quality check", "Checked against the drawing, photographed for you, packed and booked for delivery.", "1 day"],
];

export default async function WorkshopPage() {
  const { products } = await getCatalog();
  const custom = products.filter((p) => p.category.slug === "custom").slice(0, 8);
  return (
    <div className="mx-auto max-w-[1100px] px-4 pt-6 pb-10 md:px-6">
      <Breadcrumbs items={[{ name: "Home", path: "/" }, { name: "Workshop", path: "/workshop" }]} />
      <h1 className="mt-4 font-display text-[2.4rem] leading-none font-bold sm:text-5xl" style={{ fontStretch: "80%" }}>
        From drawing to your door
      </h1>
      <p className="mt-4 max-w-[62ch] text-lg text-graphite-2">Made-to-order pieces are built by our carpenters, polishers and upholsterers at Panki, then delivered and fitted by our own team. Your order page shows the stage your piece is at.</p>
      <ScrollProgressLine className="mt-10" />
      <ol className="mt-8 grid gap-8 sm:grid-cols-2">
        {STAGES.map(([t, d, time], i) => (
          <li key={t} className="border-t border-rule pt-4">
            <p className="num text-sm text-indigo">
              Stage {i + 1} · {time}
            </p>
            <h2 className="mt-1 font-display text-xl font-semibold">{t}</h2>
            <p className="mt-1 text-graphite-2">{d}</p>
          </li>
        ))}
      </ol>
      <section aria-labelledby="mto" className="mt-16">
        <h2 id="mto" className="font-display text-2xl font-semibold">
          Things we build to your size
        </h2>
        <ul className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {custom.map((p) => (
            <li key={p.slug}>
              <Link href={`/p/${p.slug}`} className="group block">
                <span className="drafting block aspect-[4/3] border border-rule-2 p-2">
                  <ArtImg slug={p.slug} sku={pickVariant(p).sku} alt="" />
                </span>
                <span className="mt-2 block text-sm font-medium group-hover:text-indigo">{p.name}</span>
              </Link>
            </li>
          ))}
        </ul>
        <Link href="/c/custom" className="mt-5 inline-block text-indigo underline">
          All made-to-order pieces
        </Link>
      </section>
    </div>
  );
}
