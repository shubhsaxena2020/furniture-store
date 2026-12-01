import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCatalog, getProduct } from "@/lib/catalog";
import { pickVariant } from "@/lib/catalog-model";
import { formatINR, inchesToCm } from "@/lib/money";
import { abs, faqLd, productLd } from "@/lib/seo";
import { CATEGORY_META, SITE } from "@/lib/site";
import { productSvg } from "@/art/product-art";
import { complementary, RELATED_ENGINE, similar } from "@/ai/related";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { BuyBox, type BuyVariant } from "@/components/BuyBox";
import { FitCheck } from "@/components/FitCheck";
import { Gallery, type GallerySlides, type Slide } from "@/components/Gallery";
import { JsonLd } from "@/components/JsonLd";
import { ProductCard } from "@/components/ProductCard";
import { VariantProvider } from "@/components/variant-context";

export const revalidate = 600;

export async function generateStaticParams() {
  return (await getCatalog()).products.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const p = await getProduct(slug);
  if (!p) return { title: "Not found", robots: { index: false } };
  const wood = p.woods[0] ? ` in ${p.woods[0].replace(/ \(.*\)/, "")}` : "";
  const title = `${p.name}: ${p.typeLabel}${wood}, ${formatINR(p.from)}`;
  const description = `${p.description} ${p.variants.length > 1 ? `${p.variants.length} options. ` : ""}${p.ready ? "Ready to ship" : `Made to order in about ${p.lead_days} days`}. Price includes GST, free delivery and installation in Kanpur and Lucknow.`.slice(0, 300);
  return { title, description, alternates: { canonical: `/p/${slug}` }, openGraph: { title, description, url: `/p/${slug}`, type: "website" } };
}

const ASSEMBLED_ON_SITE = new Set(["beds", "wardrobes", "dining", "custom"]);

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = await getProduct(slug);
  if (!p) notFound();
  const { products } = await getCatalog();
  const v0 = pickVariant(p);
  const meta = CATEGORY_META[p.category.slug];

  // Gallery: the variant's drawing, then dimensions and top view for its size.
  const bySku: Record<string, Slide[]> = {};
  const sizeViews = new Map<string, Slide[]>();
  for (const v of p.variants) {
    const front = productSvg(p, v);
    const fpKey = v.footprint ? `${v.footprint.w}x${v.footprint.d}x${v.footprint.h}` : "none";
    if (!sizeViews.has(fpKey)) {
      const views: Slide[] = [];
      const m = productSvg(p, v, { view: "measured" });
      views.push({ key: `m-${fpKey}`, label: "Dimensions", svg: m.svg, viewBox: m.viewBox, alt: `${p.name} front view with dimensions` });
      if (v.footprint) {
        const t = productSvg(p, v, { view: "plan" });
        views.push({ key: `t-${fpKey}`, label: "Top view", svg: t.svg, viewBox: t.viewBox, alt: `${p.name} top view with width and depth` });
      }
      sizeViews.set(fpKey, views);
    }
    bySku[v.sku] = [{ key: `f-${v.sku}`, label: v.name === "Standard" ? "Drawing" : v.name, svg: front.svg, viewBox: front.viewBox, alt: `${p.name}, ${v.name}` }, ...sizeViews.get(fpKey)!];
  }
  const slides: GallerySlides = { bySku, photos: p.images.map((src, i) => ({ key: `photo-${i}`, label: `Photo ${i + 1}`, src, alt: `${p.name}, photo ${i + 1}` })) };

  const buyVariants: BuyVariant[] = p.variants.map((v) => ({
    sku: v.sku,
    name: v.name,
    size: v.sizeLabel,
    finish: v.finishLabel,
    wood: v.options.wood ?? null,
    options: v.options,
    price: v.price,
    mrp: v.mrp,
    pctOff: v.pctOff,
    available: v.available,
    status: v.status,
    dims: v.footprint,
  }));
  const dims = Object.fromEntries(p.variants.map((v) => [v.sku, v.footprint]));
  const sim = similar(p, products, 8);
  const comp = complementary(p, products, v0, 6);
  const images = p.images.length ? p.images : [abs(`/p/${p.slug}/opengraph-image`)];
  const sizes = [...new Map(p.variants.filter((v) => v.footprint).map((v) => [`${v.footprint!.w}x${v.footprint!.d}x${v.footprint!.h}`, v])).values()];
  const faq = [
    { q: "Is assembly included?", a: ASSEMBLED_ON_SITE.has(p.category.slug) ? "Yes. Our fitters deliver it in parts and assemble it in your room at no extra cost." : "It arrives ready to use; our team unpacks it and takes the packing away." },
    { q: "What does the warranty cover?", a: `${p.warranty_months >= 12 ? `${Math.round(p.warranty_months / 12)} years` : `${p.warranty_months} months`} against manufacturing defects in the frame, joinery and hardware from the delivery date. Normal wear, water damage and misuse are not covered.` },
    { q: "How do I care for it?", a: /sheesham|mango|wood/i.test(`${p.woods.join(" ")} ${p.description}`) ? "Dust with a dry cotton cloth. Wipe spills at once. Keep it out of direct sun and away from damp walls; use coasters for hot dishes." : "Dust or vacuum weekly and wipe spills at once with a dry cloth." },
  ];

  return (
    <div className="mx-auto max-w-[1320px] px-4 pt-6 pb-10 md:px-6">
      <Breadcrumbs items={[{ name: "Home", path: "/" }, { name: meta?.title ?? p.category.name, path: `/c/${p.category.slug}` }, { name: p.name, path: `/p/${p.slug}` }]} />
      <VariantProvider skus={p.variants.map((v) => v.sku)} initial={v0.sku}>
        <div className="mt-5 grid gap-8 lg:grid-cols-[1.15fr_1fr] lg:gap-12">
          <Gallery slides={slides} />
          <div>
            <p className="text-sm text-muted">
              {p.typeLabel}
              {p.woods.length ? `, ${p.woods.join(" or ")}` : ""}
            </p>
            <h1 className="mt-1 font-display text-[2.1rem] leading-[1.05] font-bold sm:text-[2.6rem]" style={{ fontStretch: "82%" }}>
              {p.name}
            </h1>
            <p className="mt-3 max-w-[60ch] text-graphite-2">{p.description}</p>
            <div className="mt-6">
              <BuyBox slug={p.slug} name={p.name} kind={p.kind} gstRate={p.gst_rate} leadDays={p.lead_days} warrantyMonths={p.warranty_months} variants={buyVariants} />
            </div>
          </div>
        </div>

        <div className="mt-16 grid gap-12 lg:grid-cols-[1fr_1fr]">
          <section aria-labelledby="specs">
            <h2 id="specs" className="font-display text-2xl font-semibold">
              Specifications
            </h2>
            <dl className="mt-4 divide-y divide-rule-2 border-y border-rule text-[0.95rem]">
              {p.specs
                .filter((s) => !/^(HSN|GST)$/i.test(s.k))
                .map((s) => (
                  <div key={s.k} className="grid grid-cols-[10rem_1fr] gap-3 py-2.5">
                    <dt className="text-muted">{s.k}</dt>
                    <dd>{s.v}</dd>
                  </div>
                ))}
              <div className="grid grid-cols-[10rem_1fr] gap-3 py-2.5">
                <dt className="text-muted">Product code</dt>
                <dd className="num">{p.code}</dd>
              </div>
              <div className="grid grid-cols-[10rem_1fr] gap-3 py-2.5">
                <dt className="text-muted">Warranty</dt>
                <dd>{p.warranty_months >= 12 ? `${Math.round(p.warranty_months / 12)} years` : `${p.warranty_months} months`}</dd>
              </div>
            </dl>
          </section>
          <section aria-labelledby="dims">
            <h2 id="dims" className="font-display text-2xl font-semibold">
              Dimensions and fit
            </h2>
            {sizes.length > 0 ? (
              <table className="num mt-4 w-full border-y border-rule text-left text-[0.95rem]">
                <thead className="text-sm text-muted">
                  <tr>
                    <th className="py-2 font-normal">Option</th>
                    <th className="py-2 font-normal">Width</th>
                    <th className="py-2 font-normal">Depth</th>
                    <th className="py-2 font-normal">Height</th>
                  </tr>
                </thead>
                <tbody>
                  {sizes.map((v) => (
                    <tr key={v.sku} className="border-t border-rule-2">
                      <td className="py-2">{sizes.length === 1 ? "All options" : (v.sizeLabel ?? v.name)}</td>
                      {[v.footprint!.w, v.footprint!.d, v.footprint!.h].map((n, i) => (
                        <td key={i} className="py-2">
                          {n} in <span className="text-muted">/ {inchesToCm(n)} cm</span>
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="mt-4 text-graphite-2">Size: {p.variants.map((v) => v.name).join(", ")}.</p>
            )}
            <div className="mt-6">
              <FitCheck dims={dims} assembledOnSite={(ASSEMBLED_ON_SITE.has(p.category.slug) && !/sofa/.test(p.type)) || ["l-sofa", "sofa-set", "wooden-sofa"].includes(p.type)} legsOff={p.category.slug === "sofas" ? 4 : 0} />
            </div>
          </section>
        </div>
      </VariantProvider>

      <section aria-labelledby="delivery" className="mt-14 grid gap-10 border-t border-rule pt-10 lg:grid-cols-3">
        <div>
          <h2 id="delivery" className="font-display text-xl font-semibold">
            Delivery and installation
          </h2>
          <p className="mt-2 text-sm text-graphite-2">Free in Kanpur, Lucknow, Unnao, Kanpur Dehat, Kannauj, Etawah, Auraiya and Fatehpur. Ready-to-ship pieces arrive in about 5 days; made-to-order pieces in about {p.lead_days + 2} days. Our fitters assemble and take the packing away.</p>
          <Link href="/legal/shipping" className="mt-2 inline-block text-sm text-indigo underline">
            Delivery policy
          </Link>
        </div>
        <div>
          <h2 className="font-display text-xl font-semibold">Returns and cancellation</h2>
          <p className="mt-2 text-sm text-graphite-2">Cancel free of charge before dispatch. Report damage or a defect within 7 days of delivery for a repair, replacement or refund. Made-to-order pieces built to your size are returned only if defective or different from the agreed drawing.</p>
          <Link href="/legal/returns-refunds" className="mt-2 inline-block text-sm text-indigo underline">
            Returns and refunds
          </Link>
        </div>
        <div>
          <h2 className="font-display text-xl font-semibold">Legal declarations</h2>
          <dl className="mt-2 grid grid-cols-[8.5rem_1fr] gap-x-3 gap-y-1 text-sm text-graphite-2">
            <dt className="text-muted">Sold and made by</dt>
            <dd>{SITE.manufacturer}</dd>
            <dt className="text-muted">Country of origin</dt>
            <dd>{SITE.countryOfOrigin}</dd>
            <dt className="text-muted">Generic name</dt>
            <dd>{p.typeLabel}</dd>
            <dt className="text-muted">Net quantity</dt>
            <dd>{/set of|pair|3\+|\+2/i.test(p.name) ? "1 set" : "1 unit"}</dd>
            <dt className="text-muted">MRP</dt>
            <dd className="num">from {formatINR(p.fromMrp)} (incl. of all taxes)</dd>
            <dt className="text-muted">HSN, GST</dt>
            <dd className="num">
              {p.hsn}, {p.gst_rate}%
            </dd>
            <dt className="text-muted">Customer care</dt>
            <dd>
              {SITE.phone}, {SITE.email}
            </dd>
          </dl>
        </div>
      </section>

      <section aria-labelledby="pfaq" className="mt-12 max-w-[860px]">
        <h2 id="pfaq" className="font-display text-xl font-semibold">
          Questions about this piece
        </h2>
        <div className="mt-3 divide-y divide-rule border-y border-rule">
          {faq.map((f) => (
            <details key={f.q} className="py-3">
              <summary className="cursor-pointer font-medium">{f.q}</summary>
              <p className="mt-1 max-w-[68ch] text-sm text-graphite-2">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      {comp.length > 0 && (
        <section aria-labelledby="goes" className="mt-16">
          <h2 id="goes" className="font-display text-2xl font-semibold">
            Goes well with it
          </h2>
          <p className="mt-1 text-xs text-muted">Picked by: {RELATED_ENGINE}</p>
          <ul className="mt-5 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-6">
            {comp.map((c) => (
              <li key={c.product.slug}>
                <ProductCard p={c.product} sku={c.variant.sku} />
                <p className="mt-1 text-xs text-indigo">{c.reason}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
      {sim.length > 0 && (
        <section aria-labelledby="similar" className="mt-16">
          <h2 id="similar" className="font-display text-2xl font-semibold">
            Similar {meta?.title.toLowerCase() ?? "pieces"}
          </h2>
          <ul className="scrollbar-none mt-5 flex snap-x gap-5 overflow-x-auto pb-2">
            {sim.map((s) => (
              <li key={s.slug} className="w-[62vw] shrink-0 snap-start sm:w-[260px]">
                <ProductCard p={s} />
              </li>
            ))}
          </ul>
        </section>
      )}
      <JsonLd data={productLd(p, images)} />
      <JsonLd data={faqLd(faq)} />
    </div>
  );
}
