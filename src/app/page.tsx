import Link from "next/link";
import { getCatalog, getCategories } from "@/lib/catalog";
import { productSvg } from "@/art/product-art";
import { pickVariant } from "@/lib/catalog-model";
import { formatINR } from "@/lib/money";
import { ROOMS, roomPieces } from "@/lib/rooms";
import { SITE, STORES } from "@/lib/site";
import { faqLd } from "@/lib/seo";
import { HeroDrawing, type HeroVariant } from "@/components/HeroDrawing";
import { ArtImg } from "@/components/ArtImg";
import { ProductCard } from "@/components/ProductCard";
import { RoomImg } from "@/components/RoomScene";
import { ScrollProgressLine } from "@/components/Reveal";
import { JsonLd } from "@/components/JsonLd";

export const revalidate = 600;

const STAGES = [
  ["Design", "We draw your piece to the size of your wall."],
  ["Cutting", "Seasoned sheesham or mango wood is cut to the drawing."],
  ["Frame", "The carcass and frame are assembled and squared."],
  ["Joinery", "Mortise-and-tenon and dowel joints, glued and clamped."],
  ["Sanding", "Three grades of sanding, by hand at the edges."],
  ["Polish", "Seven coats of PU, rubbed down between coats."],
  ["Upholstery", "Foam, fabric and buttons for sofas and headboards."],
  ["Quality check", "Checked against the drawing, then packed for delivery."],
];

const FAQ = [
  { q: "Do you deliver outside Kanpur?", a: "Yes, to Lucknow, Unnao, Kanpur Dehat, Kannauj, Etawah, Auraiya and Fatehpur. Delivery and installation are free in all of them. Enter your pincode on any product to see the date." },
  { q: "What does made to order mean?", a: "The piece is built for you in our Panki workshop after you pay an advance (30%, at least ₹5,000). It takes 14–20 days depending on the item. You can change the size, wood, finish or fabric." },
  { q: "Are the prices final?", a: "Yes. Every price includes GST and free delivery and installation in our area. There are no extra charges at checkout." },
  { q: "Can I pay in EMI?", a: "Yes, at the showroom through our finance partner. Online we show an indicative EMI with the interest included, so you know the real cost." },
  { q: "Can I return furniture?", a: "Report any damage or defect within 7 days of delivery and we repair, replace or refund it. Made-to-order pieces built to your size can be returned only if they are defective or differ from the agreed drawing." },
];

export default async function Home() {
  const [{ products }, categories] = await Promise.all([getCatalog(), getCategories()]);
  const hero = products.find((p) => p.slug === "rajwada-hydraulic-storage-bed") ?? products.find((p) => p.category.slug === "beds")!;
  const heroVariants: HeroVariant[] = hero.variants.slice(0, 2).map((v) => {
    const a = productSvg(hero, v, { view: "measured", draw: true, solid: true });
    return { sku: v.sku, size: v.sizeLabel ?? v.name, price: v.price, mrp: v.mrp, w: v.footprint!.w, d: v.footprint!.d, h: v.footprint!.h, svg: a.svg, viewBox: a.viewBox, status: v.status };
  });
  // one ready-to-ship bestseller per category in turn, so the rail is not all beds
  const pool = products.filter((p) => p.ready && p.category.slug !== "custom").sort((a, b) => b.popularity - a.popularity);
  const ready: typeof pool = [];
  for (let round = 0; ready.length < 10 && round < 4; round++) for (const c of ["sofas", "beds", "office-chairs", "mattresses", "wardrobes", "dining", "decor"]) { const p = pool.filter((x) => x.category.slug === c && !ready.includes(x))[0]; if (p && ready.length < 10) ready.push(p); }
  const featuredRooms = ROOMS.slice(0, 3);
  return (
    <>
      <section className="mx-auto grid max-w-[1320px] items-center gap-8 px-4 pt-8 pb-14 md:px-6 lg:grid-cols-[1fr_1.1fr] lg:gap-14 lg:pt-14">
        <div>
          <h1 className="font-display text-[2.6rem] leading-[0.98] font-bold tracking-tight sm:text-[3.6rem] lg:text-[4.4rem]" style={{ fontStretch: "78%" }}>
            Furniture made to measure in Kanpur
          </h1>
          <p className="mt-5 max-w-[34rem] text-base leading-relaxed text-graphite-2 sm:text-lg">
            Every piece starts as a drawing at our Panki workshop. Pick a size that is ready to ship, or have it built to your wall in sheesham or mango wood. Prices include GST, delivery and installation.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/c/beds" className="grid h-12 place-items-center rounded bg-graphite px-6 font-medium text-white hover:bg-indigo">
              Shop beds
            </Link>
            <Link href="/planner" className="grid h-12 place-items-center rounded border border-graphite px-6 font-medium hover:border-indigo hover:text-indigo">
              Plan my room
            </Link>
          </div>
          <dl className="mt-9 grid max-w-md grid-cols-3 gap-4 border-t border-rule pt-5 text-sm">
            <div>
              <dt className="text-muted">Delivery</dt>
              <dd className="font-medium">Free, with fitting</dd>
            </div>
            <div>
              <dt className="text-muted">Warranty</dt>
              <dd className="font-medium">Up to 5 years</dd>
            </div>
            <div>
              <dt className="text-muted">Made to order</dt>
              <dd className="font-medium">14–20 days</dd>
            </div>
          </dl>
        </div>
        <HeroDrawing name={hero.name} slug={hero.slug} variants={heroVariants} />
      </section>

      <section aria-labelledby="cats" className="mx-auto max-w-[1320px] px-4 py-12 md:px-6">
        <h2 id="cats" className="font-display text-3xl font-semibold">
          Shop by room and piece
        </h2>
        <ul className="mt-6 grid grid-cols-2 gap-px border border-rule bg-rule sm:grid-cols-4">
          {categories.map((c) => {
            const items = products.filter((p) => p.category.slug === c.slug);
            const rep = items.find((p) => p.bestseller) ?? items[0];
            const from = Math.min(...items.map((p) => p.from));
            return (
              <li key={c.slug} className="bg-sheet">
                <Link href={`/c/${c.slug}`} className="group flex h-full flex-col p-4 hover:bg-white">
                  {rep && (
                    <span className="block aspect-[4/3] w-full transition-transform duration-500 group-hover:-translate-y-1 motion-reduce:transition-none">
                      <ArtImg slug={rep.slug} sku={pickVariant(rep).sku} alt="" />
                    </span>
                  )}
                  <span className="mt-2 flex items-baseline justify-between gap-2">
                    <span className="font-display text-xl font-semibold group-hover:text-indigo">{c.title}</span>
                    <span lang="hi" className="font-deva text-sm text-muted">
                      {c.hindi}
                    </span>
                  </span>
                  <span className="num text-sm text-muted">
                    {items.length} pieces, from {formatINR(from)}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="ready" className="py-12">
        <div className="mx-auto flex max-w-[1320px] items-end justify-between gap-4 px-4 md:px-6">
          <div>
            <h2 id="ready" className="font-display text-3xl font-semibold">
              Ready to ship this week
            </h2>
            <p className="mt-1 text-graphite-2">In stock at our godown, delivered and fitted in about five days.</p>
          </div>
          <Link href="/search?q=ready+to+ship" className="hidden shrink-0 text-indigo underline sm:block">
            All ready-to-ship pieces
          </Link>
        </div>
        <ul className="scrollbar-none mx-auto mt-6 flex max-w-[1320px] snap-x snap-mandatory gap-5 overflow-x-auto px-4 pb-2 md:px-6">
          {ready.map((p) => (
            <li key={p.slug} className="w-[68vw] shrink-0 snap-start sm:w-[290px]">
              <ProductCard p={p} />
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="workshop" className="mt-6 bg-graphite py-16 text-[#e6e8e2]">
        <div className="mx-auto max-w-[1320px] px-4 md:px-6">
          <div className="grid gap-6 lg:grid-cols-[1fr_2fr]">
            <div>
              <h2 id="workshop" className="font-display text-3xl font-semibold text-white">
                How a made-to-order piece is built
              </h2>
              <p className="mt-3 max-w-md text-[#c7cbc3]">These are the stages on our workshop board in Panki. After you order, the tracking page shows which stage your piece is at.</p>
              <Link href="/workshop" className="mt-5 inline-block text-white underline">
                See the workshop
              </Link>
            </div>
            <div>
              <ScrollProgressLine className="mb-6 bg-white/15" />
              <ol className="grid grid-cols-2 gap-x-6 gap-y-6 sm:grid-cols-4">
                {STAGES.map(([t, d], i) => (
                  <li key={t}>
                    <span className="num text-sm text-marigold">{String(i + 1).padStart(2, "0")}</span>
                    <p className="font-medium text-white">{t}</p>
                    <p className="mt-1 text-sm text-[#b9beb5]">{d}</p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="rooms" className="mx-auto max-w-[1320px] px-4 py-16 md:px-6">
        <div className="flex items-end justify-between gap-4">
          <h2 id="rooms" className="font-display text-3xl font-semibold">
            Rooms we have drawn for you
          </h2>
          <Link href="/rooms" className="shrink-0 text-indigo underline">
            All rooms
          </Link>
        </div>
        <ul className="mt-6 grid gap-6 md:grid-cols-3">
          {featuredRooms.map((r) => {
            const items = roomPieces(r, products);
            const total = items.reduce((a, x) => a + x.variant.price, 0);
            return (
              <li key={r.slug}>
                <Link href={`/rooms/${r.slug}`} className="group block">
                  <RoomImg slug={r.slug} label={`Drawing of ${r.title.toLowerCase()}`} className="aspect-[16/10] w-full border border-rule" />
                  <p className="mt-3 font-display text-xl font-semibold group-hover:text-indigo">{r.title}</p>
                  <p className="text-sm text-graphite-2">{r.blurb}</p>
                  <p className="num mt-1 text-sm text-muted">
                    {items.length} pieces, {formatINR(total)}
                  </p>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-label="Planning tools" className="mx-auto grid max-w-[1320px] gap-px border-y border-rule bg-rule px-0 md:grid-cols-2">
        <Link href="/planner" className="group bg-sheet p-8 hover:bg-white md:p-10">
          <p className="font-display text-2xl font-semibold group-hover:text-indigo">Will it fit? Plan my room</p>
          <p className="mt-2 max-w-md text-graphite-2">Give us the room size, your style and a budget. We suggest sets that fit with walking space, using the real size of every piece.</p>
        </Link>
        <Link href="/style-quiz" className="group bg-sheet p-8 hover:bg-white md:p-10">
          <p className="font-display text-2xl font-semibold group-hover:text-indigo">Not sure what you like?</p>
          <p className="mt-2 max-w-md text-graphite-2">Six quick questions about homes you love. We match your answers to the pieces that suit them.</p>
        </Link>
      </section>

      <section aria-labelledby="visit" className="mx-auto grid max-w-[1320px] gap-8 px-4 py-16 md:grid-cols-[1fr_1fr_1fr] md:px-6">
        <div>
          <h2 id="visit" className="font-display text-3xl font-semibold">
            Sit on it first
          </h2>
          <p className="mt-2 text-graphite-2">Our Mall Road showroom has sofas, beds and dining sets on the floor and every fabric swatch. The Panki workshop is open by appointment.</p>
          <Link href="/stores" className="mt-4 inline-block text-indigo underline">
            Directions and hours
          </Link>
        </div>
        {STORES.map((s) => (
          <address key={s.id} className="border-t border-rule pt-4 not-italic">
            <p className="font-medium">{s.name}</p>
            <p className="text-sm text-graphite-2">{s.address.join(", ")}</p>
            <p className="mt-1 text-sm">{s.hours}</p>
            <a href={`tel:${s.phone.replace(/\s/g, "")}`} className="num mt-1 inline-block text-sm text-indigo">
              {s.phone}
            </a>
          </address>
        ))}
      </section>

      <section aria-labelledby="faq" className="mx-auto max-w-[900px] px-4 pb-8 md:px-6">
        <h2 id="faq" className="font-display text-3xl font-semibold">
          Questions people ask at the showroom
        </h2>
        <div className="mt-5 divide-y divide-rule border-y border-rule">
          {FAQ.map((f) => (
            <details key={f.q} className="group py-4">
              <summary className="cursor-pointer list-none font-medium marker:hidden">
                <span className="flex items-center justify-between gap-4">
                  {f.q}
                  <span aria-hidden="true" className="text-xl text-indigo transition-transform group-open:rotate-45">
                    +
                  </span>
                </span>
              </summary>
              <p className="mt-2 max-w-[68ch] text-graphite-2">{f.a}</p>
            </details>
          ))}
        </div>
        <p className="mt-6 text-sm text-muted">
          Still unsure? Call {SITE.phone} or{" "}
          <Link href="/contact" className="text-indigo underline">
            send us a message
          </Link>
          .
        </p>
      </section>
      <JsonLd data={faqLd(FAQ)} />
    </>
  );
}
