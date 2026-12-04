import Link from "next/link";
import { NAV, SITE, STORES } from "@/lib/site";

export function Footer() {
  return (
    <footer className="mt-24 border-t border-rule bg-graphite text-[#d9dcd5]">
      <div className="mx-auto grid max-w-[1320px] gap-10 px-4 py-14 md:grid-cols-[1.3fr_1fr_1fr_1fr] md:px-6">
        <div>
          <p className="font-display text-3xl font-bold text-white" style={{ fontStretch: "80%" }}>
            Darukala
          </p>
          <p className="mt-3 max-w-sm text-sm leading-relaxed">Furniture drawn, cut and polished in our Panki workshop in Kanpur, and sold at our Mall Road showroom.</p>
          <p className="mt-4 grid justify-items-start gap-1 text-sm">
            <a href={SITE.phoneHref} className="inline-block py-1.5 hover:text-white">
              {SITE.phone}
            </a>
            <a href={`mailto:${SITE.email}`} className="inline-block py-1.5 hover:text-white">
              {SITE.email}
            </a>
          </p>
        </div>
        <nav aria-label="Shop">
          <p className="mb-3 text-sm font-semibold text-white">Shop</p>
          <ul className="space-y-1.5 text-sm">
            {NAV.map((n) => (
              <li key={n.href}>
                <Link href={n.href} className="hover:text-white">
                  {n.label}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/rooms" className="hover:text-white">
                Room ideas
              </Link>
            </li>
          </ul>
        </nav>
        <nav aria-label="Help">
          <p className="mb-3 text-sm font-semibold text-white">Help</p>
          <ul className="space-y-1.5 text-sm">
            {[
              ["/planner", "Plan my room"],
              ["/style-quiz", "Find my style"],
              ["/workshop", "How made to order works"],
              ["/track", "Track an order"],
              ["/stores", "Showroom & workshop"],
              ["/contact", "Contact us"],
              ["/legal/shipping", "Delivery & installation"],
              ["/legal/returns-refunds", "Returns & refunds"],
              ["/legal/warranty", "Warranty"],
            ].map(([h, l]) => (
              <li key={h}>
                <Link href={h} className="hover:text-white">
                  {l}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div>
          <p className="mb-3 text-sm font-semibold text-white">Visit</p>
          {STORES.map((s) => (
            <address key={s.id} className="mb-4 text-sm not-italic">
              <span className="text-white">{s.name}</span>
              <br />
              {s.address.join(", ")}
            </address>
          ))}
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-[1320px] flex-col gap-3 px-4 py-6 text-xs md:flex-row md:items-start md:justify-between md:px-6">
          <p className="max-w-3xl leading-relaxed">
            Sold by {SITE.legalName}, GSTIN {SITE.gstin}, {SITE.manufacturer}. All prices include GST. Country of origin: {SITE.countryOfOrigin}. Grievance officer: {SITE.grievance.name},{" "}
            <a className="underline" href={`mailto:${SITE.grievance.email}`}>
              {SITE.grievance.email}
            </a>
            . This is a demonstration store for a fictional brand: payments run in test mode and no order is delivered.
          </p>
          <ul className="flex flex-wrap gap-x-4">
            {[
              ["/legal/seller", "Seller details"],
              ["/legal/grievance", "Grievance officer"],
              ["/legal/terms", "Terms"],
              ["/legal/privacy", "Privacy"],
              ["/legal/cancellation", "Cancellation"],
            ].map(([h, l]) => (
              <li key={h}>
                <Link href={h} className="inline-block py-1.5 hover:text-white">
                  {l}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
