import type { Metadata } from "next";
import { CompareView } from "@/components/SavedLists";

export const metadata: Metadata = { title: "Compare", robots: { index: false } };

export default function ComparePage() {
  return (
    <div className="mx-auto max-w-[1320px] px-4 pt-8 pb-10 md:px-6">
      <h1 className="font-display text-4xl font-bold" style={{ fontStretch: "80%" }}>
        Compare side by side
      </h1>
      <CompareView />
    </div>
  );
}
