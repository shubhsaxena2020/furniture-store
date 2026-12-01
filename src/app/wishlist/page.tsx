import type { Metadata } from "next";
import { WishlistView } from "@/components/SavedLists";

export const metadata: Metadata = { title: "Wishlist", robots: { index: false } };

export default function WishlistPage() {
  return (
    <div className="mx-auto max-w-[1320px] px-4 pt-8 pb-10 md:px-6">
      <h1 className="font-display text-4xl font-bold" style={{ fontStretch: "80%" }}>
        Wishlist
      </h1>
      <p className="mt-2 text-graphite-2">Saved on this device.</p>
      <WishlistView />
    </div>
  );
}
