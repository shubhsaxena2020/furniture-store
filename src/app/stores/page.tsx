import type { Metadata } from "next";
import { STORES, SITE } from "@/lib/site";
import { storeLd } from "@/lib/seo";
import { JsonLd } from "@/components/JsonLd";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { LeadForm } from "@/components/LeadForm";

export const metadata: Metadata = {
  title: "Showroom and workshop in Kanpur: Mall Road and Panki",
  description: "Visit the Darukala showroom on Mall Road, Kanpur (open every day) or our Panki workshop by appointment. Directions, hours and phone numbers.",
  alternates: { canonical: "/stores" },
};

/** A schematic (not to scale) of the two locations along Kanpur's main roads. Original drawing, no map tiles. */
function KanpurSketch() {
  return (
    <svg viewBox="0 0 400 220" role="img" aria-label="Sketch of Kanpur showing the Panki workshop to the west and the Mall Road showroom in Civil Lines, with the Ganga to the north" className="h-auto w-full">
      <rect width="400" height="220" fill="#F7F8F4" />
      <path d="M0 30 C80 10 160 40 240 22 S360 8 400 20" fill="none" stroke="#8FB3C9" strokeWidth="10" strokeLinecap="round" />
      <text x="300" y="14" fontSize="10" fill="#4A6E86">Ganga</text>
      <path d="M10 150 H390" stroke="#C5CBC1" strokeWidth="6" />
      <text x="16" y="168" fontSize="9" fill="#646A72">GT Road</text>
      <path d="M260 40 L300 200" stroke="#C5CBC1" strokeWidth="5" />
      <path d="M60 60 L140 200" stroke="#C5CBC1" strokeWidth="4" />
      <circle cx="96" cy="120" r="7" fill="#22407A" />
      <text x="108" y="116" fontSize="11" fill="#23262B">Panki Workshop & Godown</text>
      <text x="108" y="130" fontSize="9" fill="#646A72">Panki Industrial Area</text>
      <circle cx="286" cy="96" r="7" fill="#E0A228" stroke="#23262B" />
      <text x="214" y="84" fontSize="11" fill="#23262B">Mall Road Showroom</text>
      <text x="298" y="112" fontSize="9" fill="#646A72">Civil Lines</text>
      <text x="300" y="210" fontSize="8" fill="#646A72">Sketch, not to scale</text>
    </svg>
  );
}

export default function StoresPage() {
  return (
    <div className="mx-auto max-w-[1320px] px-4 pt-6 pb-10 md:px-6">
      <Breadcrumbs items={[{ name: "Home", path: "/" }, { name: "Showroom & workshop", path: "/stores" }]} />
      <h1 className="mt-4 font-display text-[2.4rem] leading-none font-bold sm:text-5xl" style={{ fontStretch: "80%" }}>
        Come and sit on it
      </h1>
      <div className="mt-8 grid gap-10 lg:grid-cols-[1.2fr_1fr]">
        <div className="grid gap-8 sm:grid-cols-2">
          {STORES.map((s) => (
            <section key={s.id} id={s.id} aria-labelledby={`h-${s.id}`} className="border-t-2 border-graphite pt-4">
              <h2 id={`h-${s.id}`} className="font-display text-2xl font-semibold">
                {s.name}
              </h2>
              <address className="mt-2 not-italic text-graphite-2">
                {s.address.map((l) => (
                  <span key={l} className="block">
                    {l}
                  </span>
                ))}
              </address>
              <p className="mt-2 text-sm">{s.hours}</p>
              <p className="mt-2 flex flex-wrap gap-4 text-sm">
                <a href={`tel:${s.phone.replace(/\s/g, "")}`} className="num text-indigo underline">
                  {s.phone}
                </a>
                <a href={`https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lng}`} target="_blank" rel="noopener noreferrer" className="text-indigo underline">
                  Directions
                </a>
              </p>
              <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-graphite-2">
                {s.what.map((w) => (
                  <li key={w}>{w}</li>
                ))}
              </ul>
              <JsonLd data={{ "@context": "https://schema.org", ...storeLd(s.id) }} />
            </section>
          ))}
        </div>
        <div className="border border-rule">
          <KanpurSketch />
        </div>
      </div>
      <section aria-labelledby="book" className="mt-14 max-w-2xl">
        <h2 id="book" className="font-display text-2xl font-semibold">
          Book a visit or a home measurement
        </h2>
        <p className="mt-1 text-graphite-2">We keep the pieces you want to see on the floor, or send a carpenter to measure your room in Kanpur.</p>
        <div className="mt-4">
          <LeadForm topic="visit" messageLabel="When would you like to come, and what to see?" messagePlaceholder="e.g. Saturday evening, king beds and L-shape sofas" submitLabel="Book a visit" />
        </div>
        <p className="mt-4 text-sm text-muted">Or call {SITE.phone}.</p>
      </section>
    </div>
  );
}
