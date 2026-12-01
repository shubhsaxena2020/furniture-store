import { productSvg } from "@/art/product-art";
import type { Product, Variant } from "@/lib/catalog-model";

/**
 * A drawn room: the room's pieces at their real relative sizes, standing on one floor line in front of
 * a wall, with a window. Pure SVG, rendered on the server.
 */
export function roomSceneSvg(items: { product: Product; variant: Variant }[], wall: string, floor: string): { svg: string; viewBox: string; w: number; h: number } {
  const gap = 10;
  const arts = items.map((it) => productSvg(it.product, it.variant, { tight: true }));
  const width = arts.reduce((a, x) => a + x.width, 0) + gap * (arts.length + 1);
  const W = Math.max(width, 200);
  const floorY = 0;
  const wallH = Math.max(110, ...arts.map((a) => a.height + 26));
  const H = wallH + 26;
  const starts = arts.map((_, i) => (W - width) / 2 + gap + arts.slice(0, i).reduce((s, a) => s + a.width + gap, 0));
  const placed = arts.map((a, i) => {
    const x = starts[i];
    return `<svg x="${x.toFixed(1)}" y="${(floorY - a.height + 1.5).toFixed(1)}" width="${a.width.toFixed(1)}" height="${a.height.toFixed(1)}" viewBox="${a.viewBox}" overflow="visible">${a.svg}</svg>`;
  });
  const win = `<rect x="${W * 0.62}" y="${-wallH + 14}" width="${W * 0.16}" height="${wallH * 0.42}" fill="#F4F6F2" stroke="#26324A" stroke-width=".6"/><line x1="${W * 0.7}" y1="${-wallH + 14}" x2="${W * 0.7}" y2="${-wallH + 14 + wallH * 0.42}" stroke="#26324A" stroke-width=".5"/>`;
  const svg = `<rect x="0" y="${-wallH}" width="${W}" height="${wallH}" fill="${wall}"/>${win}<rect x="0" y="0" width="${W}" height="26" fill="${floor}"/><line x1="0" y1="0" x2="${W}" y2="0" stroke="#26324A" stroke-width=".6"/><rect x="0" y="-4" width="${W}" height="4" fill="#fff" fill-opacity=".35"/>${placed.join("")}`;
  return { svg, viewBox: `0 ${-wallH} ${W} ${H}`, w: W, h: H };
}

export function RoomScene({ items, wall, floor, label, className }: { items: { product: Product; variant: Variant }[]; wall: string; floor: string; label: string; className?: string }) {
  const s = roomSceneSvg(items, wall, floor);
  return (
    <span className={`art block ${className ?? ""}`}>
      <svg viewBox={s.viewBox} role="img" aria-label={label} preserveAspectRatio="xMidYMid slice" dangerouslySetInnerHTML={{ __html: s.svg }} />
    </span>
  );
}

/** The same drawing as a cached image file (for grids of rooms). */
export function RoomImg({ slug, label, className, eager }: { slug: string; label: string; className?: string; eager?: boolean }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- SVG drawing served by /art/room, no optimisation needed
    <img src={`/art/room/${slug}`} alt={label} width={1200} height={600} loading={eager ? "eager" : "lazy"} decoding="async" className={`block object-cover ${className ?? ""}`} />
  );
}
