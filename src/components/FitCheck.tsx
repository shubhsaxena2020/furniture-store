"use client";

import { useState } from "react";
import { useVariant } from "./variant-context";

type D = { w: number; d: number; h: number; approx: boolean } | null;

/** "Will it fit?": through the door (for pieces delivered assembled) and against your wall. */
export function FitCheck({ dims, assembledOnSite, legsOff = 0 }: { dims: Record<string, D>; assembledOnSite: boolean; legsOff?: number }) {
  const { sku } = useVariant();
  const d = dims[sku];
  const [door, setDoor] = useState({ w: "33", h: "80" });
  const [wall, setWall] = useState("");
  if (!d) return <p className="text-sm text-muted">We do not list exact dimensions for this piece. Call us and we will measure it for you.</p>;
  const dw = Number(door.w);
  const dh = Number(door.h);
  const [a, b] = [d.w, d.d, d.h - legsOff].sort((x, y) => x - y);
  const fitsDoor = a <= dw && b <= dh;
  const wallIn = Number(wall) * 12;
  const spare = wallIn ? wallIn - d.w : null;
  return (
    <div className="grid gap-5 sm:grid-cols-2" data-testid="fit-check">
      <div>
        <p className="text-sm font-medium">Through your door</p>
        <div className="mt-2 flex gap-2 text-sm">
          <label className="grid gap-1">
            Width (in)
            <input value={door.w} onChange={(e) => setDoor({ ...door, w: e.target.value.replace(/[^\d.]/g, "").slice(0, 4) })} inputMode="decimal" className="num h-10 w-24 rounded border border-rule bg-white px-2" />
          </label>
          <label className="grid gap-1">
            Height (in)
            <input value={door.h} onChange={(e) => setDoor({ ...door, h: e.target.value.replace(/[^\d.]/g, "").slice(0, 4) })} inputMode="decimal" className="num h-10 w-24 rounded border border-rule bg-white px-2" />
          </label>
        </div>
        <p className={`mt-2 text-sm ${assembledOnSite || fitsDoor ? "text-ok" : "text-danger"}`} aria-live="polite">
          {assembledOnSite
            ? "It comes in parts and our fitters assemble it in your room, so any normal door works."
            : fitsDoor
              ? `Fits: carried on its side${legsOff ? " with the legs off" : ""}, its smallest side (${a} in) passes a ${dw} in door.`
              : `Tight: the piece is at least ${a} × ${b} in on its side. Call us; we can remove legs or plan another route.`}
        </p>
      </div>
      <div>
        <label className="grid gap-1 text-sm font-medium" htmlFor="wall">
          Against your wall (ft)
        </label>
        <input id="wall" value={wall} onChange={(e) => setWall(e.target.value.replace(/[^\d.]/g, "").slice(0, 4))} inputMode="decimal" placeholder="e.g. 10" className="num mt-2 h-10 w-28 rounded border border-rule bg-white px-2 text-sm" />
        {spare !== null && (
          <p className={`mt-2 text-sm ${spare >= 0 ? "text-ok" : "text-danger"}`} aria-live="polite">
            {spare >= 0 ? `Leaves ${Math.round(spare)} in (${Math.round(spare * 2.54)} cm) of wall, about ${Math.round(spare / 2)} in each side.` : `Too wide by ${Math.round(-spare)} in. Try a smaller size or a custom build.`}
          </p>
        )}
      </div>
      {d.approx && <p className="text-xs text-muted sm:col-span-2">Dimensions for this piece are typical sizes, not measured; check with us before ordering.</p>}
    </div>
  );
}
