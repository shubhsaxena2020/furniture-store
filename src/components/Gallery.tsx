"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Icon } from "./Icon";
import { useVariant } from "./variant-context";
import { useDialog } from "./use-dialog";

export type Slide = { key: string; label: string; svg?: string; viewBox?: string; src?: string; alt: string };
export type GallerySlides = { bySku: Record<string, Slide[]>; photos: Slide[] };

/** Drawings for the selected variant (front, dimensions, top view) + any owner photos; hover lens and full-screen viewer. */
export function Gallery({ slides }: { slides: GallerySlides }) {
  const { sku } = useVariant();
  const list = [...(slides.bySku[sku] ?? Object.values(slides.bySku)[0]), ...slides.photos];
  const [i, setI] = useState(0);
  const [full, setFull] = useState(false);
  const [lens, setLens] = useState<{ x: number; y: number } | null>(null);
  const reduce = useReducedMotion();
  const cur = list[Math.min(i, list.length - 1)];
  const touch = useRef<number | null>(null);

  const fullRef = useDialog<HTMLDivElement>(full, () => setFull(false));
  const n = list.length;
  const go = (d: number) => setI((x) => (x + d + n) % n);

  useEffect(() => {
    if (!full) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- go only depends on the slide count
  }, [full, n]);

  const render = (s: Slide, big = false, decorative = false) =>
    s.src ? (
      <Image src={s.src} alt={decorative ? "" : s.alt} fill sizes={big ? "100vw" : "(max-width: 1024px) 100vw, 55vw"} className="object-contain" />
    ) : (
      <span className="art block h-full w-full">
        <svg viewBox={s.viewBox} {...(decorative ? { "aria-hidden": true } : { role: "img", "aria-label": s.alt })} dangerouslySetInnerHTML={{ __html: s.svg ?? "" }} />
      </span>
    );

  return (
    <div className="lg:sticky lg:top-24">
      <div
        className="drafting relative aspect-[4/3] cursor-zoom-in overflow-hidden border border-rule"
        onMouseMove={(e) => {
          if (reduce) return;
          const r = e.currentTarget.getBoundingClientRect();
          setLens({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 });
        }}
        onMouseLeave={() => setLens(null)}
        onClick={() => setFull(true)}
        onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (touch.current === null) return;
          const dx = e.changedTouches[0].clientX - touch.current;
          if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
          touch.current = null;
        }}
        data-testid="gallery"
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={`${sku}-${cur.key}`}
            className="absolute inset-0 p-4"
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            style={lens ? { transform: "scale(1.9)", transformOrigin: `${lens.x}% ${lens.y}%` } : undefined}
          >
            {render(cur)}
          </motion.div>
        </AnimatePresence>
        <button type="button" aria-label="Open full screen" className="absolute right-3 bottom-3 grid size-10 place-items-center rounded-full border border-rule bg-sheet/90" onClick={(e) => (e.stopPropagation(), setFull(true))}>
          <Icon name="zoom" size={18} />
        </button>
        <span className="absolute bottom-3 left-3 rounded-sm bg-sheet/90 px-2 py-0.5 text-xs text-graphite-2">{cur.label}</span>
      </div>
      <ul className="mt-3 flex gap-2 overflow-x-auto" aria-label="Views">
        {list.map((s, j) => (
          <li key={s.key} className="shrink-0">
            <button
              type="button"
              onClick={() => setI(j)}
              aria-current={j === i}
              className={`drafting relative block h-16 w-20 overflow-hidden border p-1 ${j === i ? "border-indigo ring-1 ring-indigo" : "border-rule hover:border-indigo/50"}`}
            >
              <span className="sr-only">Show {s.label}</span>
              {render(s, false, true)}
            </button>
          </li>
        ))}
      </ul>
      <AnimatePresence>
        {full && (
          <motion.div ref={fullRef} role="dialog" aria-modal="true" aria-label="Full-screen view" className="fixed inset-0 z-[60] flex flex-col bg-sheet" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="flex items-center justify-between border-b border-rule px-4 py-3">
              <p className="text-sm">{cur.label}</p>
              <button type="button" aria-label="Close" className="p-2" onClick={() => setFull(false)}>
                <Icon name="close" />
              </button>
            </div>
            <div className="drafting relative flex-1 touch-pinch-zoom overflow-auto p-4">{render(cur, true)}</div>
            <div className="flex justify-center gap-3 border-t border-rule p-3">
              <button type="button" className="rounded border border-rule px-4 py-2" onClick={() => go(-1)}>
                Previous
              </button>
              <button type="button" className="rounded border border-rule px-4 py-2" onClick={() => go(1)}>
                Next
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
