"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Icon } from "./Icon";
import { COMPARE_MAX, useStore } from "./store-provider";

/** Wishlist heart and compare toggle on a product card. */
export function CardActions({ slug, name }: { slug: string; name: string }) {
  const { wishlist, toggleWish, compare, toggleCompare, ready } = useStore();
  const [full, setFull] = useState(false);
  const reduce = useReducedMotion();
  const saved = ready && wishlist.includes(slug);
  const comparing = ready && compare.includes(slug);
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 flex aspect-[4/3] flex-col items-end justify-between p-2">
      <motion.button
        type="button"
        aria-pressed={saved}
        aria-label={saved ? `Remove ${name} from wishlist` : `Save ${name} to wishlist`}
        onClick={() => toggleWish(slug)}
        whileTap={reduce ? undefined : { scale: 0.8 }}
        className={`pointer-events-auto grid size-9 place-items-center rounded-full border bg-sheet/90 backdrop-blur transition-colors ${saved ? "border-marigold text-marigold-ink" : "border-rule text-graphite-2 hover:text-indigo"}`}
      >
        <motion.span key={String(saved)} initial={reduce || !saved ? false : { scale: 0.5 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 600, damping: 15 }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill={saved ? "#E0A228" : "none"} stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
            <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" />
          </svg>
        </motion.span>
      </motion.button>
      <label className={`pointer-events-auto flex cursor-pointer items-center gap-1 rounded-full border bg-sheet/90 px-2 py-1 text-[11px] backdrop-blur transition-opacity ${comparing ? "border-indigo text-indigo opacity-100" : "border-rule text-graphite-2 md:opacity-0 md:group-focus-within:opacity-100 md:group-hover:opacity-100"}`}>
        <input
          type="checkbox"
          className="size-3 accent-indigo"
          checked={comparing}
          onChange={() => {
            const ok = toggleCompare(slug);
            setFull(!ok);
          }}
        />
        Compare
        <Icon name="compare" size={12} />
      </label>
      {full && (
        <span role="status" className="pointer-events-auto absolute bottom-10 rounded bg-graphite px-2 py-1 text-[11px] text-white">
          Compare up to {COMPARE_MAX}
        </span>
      )}
    </div>
  );
}
