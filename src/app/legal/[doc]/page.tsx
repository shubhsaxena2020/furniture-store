import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LEGAL, LEGAL_UPDATED } from "@/lib/legal";
import { Breadcrumbs } from "@/components/Breadcrumbs";

export function generateStaticParams() {
  return LEGAL.map((d) => ({ doc: d.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ doc: string }> }): Promise<Metadata> {
  const { doc } = await params;
  const d = LEGAL.find((x) => x.slug === doc);
  if (!d) return {};
  return { title: d.title, description: d.summary, alternates: { canonical: `/legal/${d.slug}` } };
}

export default async function LegalPage({ params }: { params: Promise<{ doc: string }> }) {
  const { doc } = await params;
  const d = LEGAL.find((x) => x.slug === doc);
  if (!d) notFound();
  return (
    <div className="mx-auto grid max-w-[1100px] gap-10 px-4 pt-6 pb-10 md:grid-cols-[220px_1fr] md:px-6">
      <nav aria-label="Policies" className="order-2 md:order-1">
        <ul className="space-y-1.5 text-sm md:sticky md:top-24">
          {LEGAL.map((x) => (
            <li key={x.slug}>
              <Link href={`/legal/${x.slug}`} aria-current={x.slug === d.slug ? "page" : undefined} className={x.slug === d.slug ? "font-medium text-indigo" : "hover:text-indigo"}>
                {x.title}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <article className="order-1 md:order-2">
        <Breadcrumbs items={[{ name: "Home", path: "/" }, { name: d.title, path: `/legal/${d.slug}` }]} />
        <h1 className="mt-4 font-display text-4xl font-bold" style={{ fontStretch: "80%" }}>
          {d.title}
        </h1>
        <p className="mt-2 text-graphite-2">{d.summary}</p>
        <p className="mt-1 text-sm text-muted">Last updated {LEGAL_UPDATED}. Darukala Furniture is a fictional demo business; details marked DEMO are placeholders.</p>
        {d.sections.map((s) => (
          <section key={s.h} className="mt-8">
            <h2 className="font-display text-xl font-semibold">{s.h}</h2>
            {s.p.map((t) => (
              <p key={t} className="mt-2 max-w-[68ch] text-graphite-2">
                {t}
              </p>
            ))}
          </section>
        ))}
      </article>
    </div>
  );
}
