import { getCatalog } from "@/lib/catalog";
import { ROOMS, roomPieces } from "@/lib/rooms";
import { roomSceneSvg } from "@/components/RoomScene";

// Static, built from the catalogue snapshot at build time (see /art/p/[slug]/[sku]).
export const dynamic = "force-static";
export const revalidate = false;
export const generateStaticParams = async () => ROOMS.map((r) => ({ room: r.slug }));

/** A drawn room as a cacheable SVG file. */
export async function GET(_: Request, { params }: { params: Promise<{ room: string }> }) {
  const { room } = await params;
  const r = ROOMS.find((x) => x.slug === room);
  if (!r) return new Response("Not found", { status: 404 });
  const { products } = await getCatalog();
  const s = roomSceneSvg(roomPieces(r, products), r.wall, r.floor);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${s.viewBox}" preserveAspectRatio="xMidYMid slice" width="1200" height="${Math.round((1200 * s.h) / s.w)}">${s.svg}</svg>`;
  return new Response(svg, { headers: { "content-type": "image/svg+xml; charset=utf-8", "cache-control": "public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400", "x-content-type-options": "nosniff" } });
}
