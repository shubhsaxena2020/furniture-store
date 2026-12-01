import type { Metadata } from "next";
import { Planner } from "@/components/Planner";
import { PLANNER_ENGINE } from "@/ai/planner";

export const metadata: Metadata = {
  title: "Room planner: find furniture that fits your room",
  description: "Enter your room size, style and budget. We suggest beds, wardrobes, sofas and dining sets that fit with walking space, using the real size of every piece.",
  alternates: { canonical: "/planner" },
};

export default function PlannerPage() {
  return (
    <div className="mx-auto max-w-[1320px] px-4 pt-8 pb-10 md:px-6">
      <h1 className="font-display text-[2.4rem] leading-none font-bold sm:text-5xl" style={{ fontStretch: "80%" }}>
        Will it fit? Plan my room
      </h1>
      <p className="mt-3 max-w-[64ch] text-graphite-2">
        Indian rooms are often 10 to 12 feet across, so size matters more than anything. Give us the room, and we place real pieces from our catalogue against your walls with space to walk, open doors and pull out chairs, then keep the total within your budget.
      </p>
      <p className="mt-1 text-xs text-muted">How it works: {PLANNER_ENGINE}. No AI model or personal data is used.</p>
      <div className="mt-8">
        <Planner />
      </div>
    </div>
  );
}
