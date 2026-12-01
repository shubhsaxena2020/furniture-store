"use client";

import { useState } from "react";
import { useStore } from "./store-provider";

export function AddAllButton({ skus }: { skus: string[] }) {
  const { addMany } = useStore();
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        addMany(skus);
        setDone(true);
      }}
      className="mt-4 h-12 w-full rounded bg-graphite font-medium text-white hover:bg-indigo"
    >
      {done ? "Added to cart" : "Add the whole room to cart"}
    </button>
  );
}
