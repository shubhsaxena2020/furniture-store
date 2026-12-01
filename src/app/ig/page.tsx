import type { Metadata } from "next";
import Link from "next/link";
import { LeadForm } from "@/components/LeadForm";

export const metadata: Metadata = {
  title: "From Instagram",
  description: "Saw a piece on our Instagram? Ask for the price, size or a custom version here.",
  alternates: { canonical: "/ig" },
};

/** Link-in-bio landing for Instagram: enquiries arrive in the back office as Instagram leads. */
export default function InstagramPage() {
  const links = [
    ["/c/sofas", "Sofas"],
    ["/c/beds", "Beds"],
    ["/c/custom", "Made to order"],
    ["/rooms", "Room ideas"],
    ["/planner", "Plan my room"],
    ["/stores", "Visit the showroom"],
  ];
  return (
    <div className="mx-auto max-w-md px-4 pt-10 pb-10">
      <p className="font-display text-4xl font-bold" style={{ fontStretch: "80%" }}>
        Darukala
      </p>
      <h1 className="mt-2 text-lg text-graphite-2">Saw something on our Instagram? Ask us about it.</h1>
      <div className="mt-6 border border-rule bg-sheet p-5">
        <LeadForm source="instagram" topic="instagram" messageLabel="Which post, and what do you want to know?" messagePlaceholder="e.g. the walnut bed from Tuesday's reel: price for king size?" submitLabel="Send" compact />
      </div>
      <ul className="mt-8 grid gap-2">
        {links.map(([h, l]) => (
          <li key={h}>
            <Link href={h} className="block rounded border border-graphite px-4 py-3 text-center font-medium hover:border-indigo hover:text-indigo">
              {l}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
