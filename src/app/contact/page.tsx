import type { Metadata } from "next";
import Link from "next/link";
import { SITE, whatsappLink } from "@/lib/site";
import { LeadForm } from "@/components/LeadForm";
import { Breadcrumbs } from "@/components/Breadcrumbs";

export const metadata: Metadata = {
  title: "Contact us",
  description: "Call, WhatsApp or send an enquiry to Darukala Furniture, Kanpur. We reply within one working day.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-[1100px] px-4 pt-6 pb-10 md:px-6">
      <Breadcrumbs items={[{ name: "Home", path: "/" }, { name: "Contact", path: "/contact" }]} />
      <h1 className="mt-4 font-display text-[2.4rem] leading-none font-bold sm:text-5xl" style={{ fontStretch: "80%" }}>
        Talk to us
      </h1>
      <div className="mt-8 grid gap-12 lg:grid-cols-[1.4fr_1fr]">
        <section aria-labelledby="form">
          <h2 id="form" className="font-display text-2xl font-semibold">
            Send an enquiry
          </h2>
          <p className="mt-1 mb-5 text-graphite-2">Tell us what you need. A person from our showroom calls or WhatsApps you back, 10:30–20:30.</p>
          <LeadForm />
        </section>
        <aside className="space-y-6 text-[0.95rem]">
          <div>
            <h2 className="font-semibold">Phone</h2>
            <a href={SITE.phoneHref} className="num text-indigo underline">
              {SITE.phone}
            </a>
          </div>
          <div>
            <h2 className="font-semibold">WhatsApp</h2>
            <a href={whatsappLink("Hi Darukala, I have a question about ")} target="_blank" rel="noopener noreferrer" className="text-indigo underline">
              Chat with the showroom
            </a>
          </div>
          <div>
            <h2 className="font-semibold">Email</h2>
            <a href={`mailto:${SITE.email}`} className="text-indigo underline">
              {SITE.email}
            </a>
          </div>
          <div>
            <h2 className="font-semibold">Complaints</h2>
            <p className="text-graphite-2">
              Our grievance officer acknowledges every complaint within 48 hours and resolves it within a month:{" "}
              <Link href="/legal/grievance" className="text-indigo underline">
                grievance officer
              </Link>
              .
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
