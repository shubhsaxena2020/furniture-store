/**
 * Procedural product drawings: original, deterministic SVG "measured drawings" of every catalogue item,
 * built from the product type, its real dimensions (inches) and the variant's finish or fabric.
 * Front elevations (with an oblique top for mattresses and rugs), plan views, and a measured view with
 * dimension lines. Output is SVG markup (string), used inline by the pages and by the OG image route.
 */
import { LINE, shade, type Pal } from "./palette";

export type ArtInput = { type: string; w: number; d: number; h: number; pal: Pal; seed?: number; name?: string };
export type View = "front" | "measured" | "plan";
export type ArtOptions = { view?: View; draw?: boolean; aspect?: number; shadow?: boolean; label?: (inches: number) => string; tight?: boolean; solid?: boolean };

type Box = { minX: number; maxX: number; maxY: number };

class Pen {
  out: string[] = [];
  box: Box = { minX: Infinity, maxX: -Infinity, maxY: 0 };
  /** How far content reaches below the floor line / front edge (plan door swings), in inches. */
  down = 0;
  constructor(
    public draw: boolean,
    public seed: number,
  ) {}
  private pl() {
    return this.draw ? ' pathLength="1"' : "";
  }
  private grow(x0: number, x1: number, top: number) {
    this.box.minX = Math.min(this.box.minX, x0);
    this.box.maxX = Math.max(this.box.maxX, x1);
    this.box.maxY = Math.max(this.box.maxY, top);
  }
  /** Rectangle with its bottom edge `y` inches above the floor. */
  rect(x: number, y: number, w: number, h: number, fill: string, rx = 0, extra = "") {
    if (w <= 0 || h <= 0) return this;
    this.grow(x, x + w, y + h);
    this.out.push(`<rect x="${f(x)}" y="${f(-(y + h))}" width="${f(w)}" height="${f(h)}"${rx ? ` rx="${f(rx)}"` : ""} fill="${fill}"${this.pl()}${extra}/>`);
    return this;
  }
  /** Polygon from floor-up points. */
  poly(pts: [number, number][], fill: string, extra = "") {
    for (const [x, y] of pts) this.grow(x, x, y);
    this.out.push(`<polygon points="${pts.map(([x, y]) => `${f(x)},${f(-y)}`).join(" ")}" fill="${fill}"${this.pl()}${extra}/>`);
    return this;
  }
  /** Raw path in SVG coordinates (y already negative). */
  path(d: string, fill: string, extra = "", bounds?: [number, number, number]) {
    if (bounds) this.grow(bounds[0], bounds[1], bounds[2]);
    this.out.push(`<path d="${d}" fill="${fill}"${this.pl()}${extra}/>`);
    return this;
  }
  circle(cx: number, cy: number, r: number, fill: string, extra = "") {
    this.grow(cx - r, cx + r, cy + r);
    this.out.push(`<circle cx="${f(cx)}" cy="${f(-cy)}" r="${f(r)}" fill="${fill}"${this.pl()}${extra}/>`);
    return this;
  }
  ellipse(cx: number, cy: number, rx: number, ry: number, fill: string, extra = "") {
    this.grow(cx - rx, cx + rx, cy + ry);
    this.out.push(`<ellipse cx="${f(cx)}" cy="${f(-cy)}" rx="${f(rx)}" ry="${f(ry)}" fill="${fill}"${this.pl()}${extra}/>`);
    return this;
  }
  line(x1: number, y1: number, x2: number, y2: number, extra = "") {
    this.out.push(`<line x1="${f(x1)}" y1="${f(-y1)}" x2="${f(x2)}" y2="${f(-y2)}"${this.pl()}${extra}/>`);
    return this;
  }
  /** Faint wood-grain strokes inside a panel (deterministic). */
  grain(x: number, y: number, w: number, h: number, color: string, n = 3) {
    for (let i = 0; i < n; i++) {
      const t = rand(this.seed + i * 7 + Math.round(x * 3 + y));
      const yy = y + h * (0.2 + 0.6 * ((i + t) / n));
      const a = h * 0.04 * (t - 0.5);
      this.out.push(`<path d="M${f(x + w * 0.08)} ${f(-yy)} Q${f(x + w * 0.5)} ${f(-(yy + a + h * 0.05))} ${f(x + w * 0.92)} ${f(-yy)}" fill="none" stroke="${color}" stroke-opacity=".35" stroke-width=".5"/>`);
    }
    return this;
  }
  /** Diagonal hatch (cane, mesh, rattan) clipped by eye to a rectangle. */
  hatch(x: number, y: number, w: number, h: number, step: number, color: string, both = true) {
    const parts: string[] = [];
    for (let s = -h; s < w; s += step) {
      const x1 = Math.max(x, x + s);
      const y1 = y + Math.max(0, -s);
      const x2 = Math.min(x + w, x + s + h);
      const y2 = y + Math.min(h, w - s);
      if (x2 > x1) parts.push(`M${f(x1)} ${f(-y1)}L${f(x2)} ${f(-y2)}`);
      if (both && x2 > x1) parts.push(`M${f(x1)} ${f(-(y + h - (y1 - y)))}L${f(x2)} ${f(-(y + h - (y2 - y)))}`);
    }
    this.out.push(`<path d="${parts.join("")}" fill="none" stroke="${color}" stroke-opacity=".45" stroke-width=".45"/>`);
    return this;
  }
  shade(x: number, y: number, w: number, h: number, dark = true) {
    this.out.push(`<rect x="${f(x)}" y="${f(-(y + h))}" width="${f(w)}" height="${f(h)}" fill="${dark ? "#000" : "#fff"}" fill-opacity="${dark ? ".12" : ".18"}" stroke="none"/>`);
    return this;
  }
}

const f = (n: number) => (Math.round(n * 100) / 100).toString();
function rand(s: number) {
  const x = Math.sin(s * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

/* ───────────── drawings ───────────── */

function legs(p: Pen, x0: number, x1: number, h: number, w: number, fill: string, inset = 2) {
  p.rect(x0 + inset, 0, w, h, fill);
  p.rect(x1 - inset - w, 0, w, h, fill);
}

function bed(p: Pen, a: ArtInput) {
  const { w: W, h: H, pal, type } = a;
  const woodDk = pal.woodDk;
  const pillow = "#F4F2EC";
  if (type === "bunk-bed") return bunk(p, a);
  const platform = type === "platform-bed";
  const storage = type === "storage-bed" || type === "box-bed";
  const baseTop = platform ? 10 : storage ? 16 : 14;
  // headboard (behind)
  const hbTop = platform ? H * 0.82 : H;
  if (type === "carved-bed") {
    p.path(`M0 ${-baseTop}V${-(hbTop - 6)}Q${W / 2} ${-(hbTop + 8)} ${W} ${-(hbTop - 6)}V${-baseTop}Z`, pal.wood, "", [0, W, hbTop + 2]);
    p.grain(2, baseTop, W - 4, hbTop - baseTop - 6, woodDk, 4);
    const cx = W / 2, cy = hbTop - 12;
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      p.ellipse(cx + Math.cos(ang) * 5, cy + Math.sin(ang) * 5, 2.6, 2.6, shade(pal.wood, -0.18));
    }
    p.circle(cx, cy, 3, woodDk);
    p.rect(6, baseTop + 6, 8, hbTop - baseTop - 16, shade(pal.wood, -0.12), 1).rect(W - 14, baseTop + 6, 8, hbTop - baseTop - 16, shade(pal.wood, -0.12), 1);
  } else if (type === "upholstered-bed") {
    p.rect(-1, baseTop, W + 2, hbTop - baseTop, pal.woodDk, 4);
    p.rect(2, baseTop + 2, W - 4, hbTop - baseTop - 4, "#8C8F86", 3);
    for (let yy = baseTop + 10; yy < hbTop - 4; yy += 7) for (let xx = 8; xx < W - 6; xx += 9) p.circle(xx + ((yy / 7) % 2 ? 4.5 : 0), yy, 0.7, "#5E615A");
  } else {
    p.rect(0, baseTop, W, hbTop - baseTop, pal.wood, platform ? 1 : 0.5);
    p.grain(1, baseTop, W - 2, hbTop - baseTop, woodDk, 4);
    if (type === "panel-bed" || type === "kids-bed") {
      const n = type === "kids-bed" ? 2 : 3;
      const gw = (W - 8 - (n - 1) * 3) / n;
      for (let i = 0; i < n; i++) p.rect(4 + i * (gw + 3), baseTop + 10, gw, hbTop - baseTop - 14, shade(pal.wood, -0.1), 1);
    }
    if (type === "storage-bed" || type === "box-bed") for (let yy = baseTop + 8; yy < hbTop - 2; yy += 6) p.line(2, yy, W - 2, yy, ` stroke-opacity=".5"`);
    if (type === "four-poster-bed") {
      const top = H * 1.75;
      p.rect(-2, 0, 4, top, woodDk, 1).rect(W - 2, 0, 4, top, woodDk, 1);
      p.rect(-3, top - 3, W + 6, 3, pal.wood);
      p.path(`M2 ${-(top - 3)}Q${W / 2} ${-(top - 14)} ${W - 2} ${-(top - 3)}`, "none", ` stroke-dasharray="2 2"`);
    }
  }
  // base / frame
  if (!platform && !storage) legs(p, 0, W, 6, 4, woodDk, 1);
  p.rect(platform ? -4 : 0, platform ? 1 : storage ? 2 : 6, platform ? W + 8 : W, baseTop - (platform ? 1 : storage ? 2 : 6), storage ? pal.wood : woodDk, 0.5);
  if (type === "box-bed") {
    const dw = (W - 12) / 2;
    p.rect(4, 4, dw, baseTop - 7, shade(pal.wood, -0.08), 0.5).rect(8 + dw, 4, dw, baseTop - 7, shade(pal.wood, -0.08), 0.5);
    p.rect(4 + dw / 2 - 3, baseTop - 7, 6, 1, woodDk).rect(8 + dw * 1.5 - 3, baseTop - 7, 6, 1, woodDk);
  }
  if (type === "storage-bed") p.shade(0, 2, W, 3);
  // mattress + pillows
  p.rect(2, baseTop, W - 4, 8, pal.cover, 2);
  p.rect(2, baseTop + 4, W - 4, 1.2, shade(pal.cover, -0.12));
  const pw = Math.min(26, (W - 12) / 2);
  p.rect(5, baseTop + 7, pw, 6, pillow, 3).rect(W - 5 - pw, baseTop + 7, pw, 6, pillow, 3);
  // footboard
  if (type === "panel-bed" || type === "carved-bed" || type === "four-poster-bed") {
    p.rect(-1, 4, W + 2, baseTop + 2 - 4, shade(pal.wood, -0.05), 0.8);
    p.grain(0, 4, W, baseTop - 2, woodDk, 2);
  }
}

function bunk(p: Pen, a: ArtInput) {
  const { w: W, h: H, pal } = a;
  p.rect(0, 0, 3, H, pal.woodDk, 0.5).rect(W - 3, 0, 3, H, pal.woodDk, 0.5);
  for (const y of [8, H * 0.55]) {
    p.rect(3, y, W - 6, 5, pal.wood).rect(4, y + 5, W - 8, 6, pal.cover, 2);
    p.rect(4, y + 11, 16, 4, "#F4F2EC", 2);
  }
  p.rect(3, H - 8, W * 0.6, 3, pal.wood);
  const lx = W - 18;
  p.rect(lx, 0, 1.6, H * 0.55 + 11, pal.woodDk).rect(lx + 12, 0, 1.6, H * 0.55 + 11, pal.woodDk);
  for (let y = 8; y < H * 0.55 + 8; y += 8) p.rect(lx, y, 13.6, 1.4, pal.wood);
}

function sofa(p: Pen, a: ArtInput, x0 = 0, Wover?: number, seatsOver?: number) {
  const W = Wover ?? a.w;
  const H = a.h;
  const pal = a.pal;
  const t = a.type;
  const legC = "#5A3720";
  const fab = pal.fab;
  const fabDk = pal.fabDk;
  if (t === "sofa-set" && Wover === undefined) {
    const main = 78, side = 36, gap = 6;
    sofa(p, { ...a, type: "recliner-arm" }, 0, side, 1);
    sofa(p, { ...a, type: "sofa-3" }, side + gap, main, 3);
    sofa(p, { ...a, type: "recliner-arm" }, side + gap + main + gap, side, 1);
    return;
  }
  if (t === "wooden-sofa" && Wover === undefined) {
    const main = Math.min(a.w, 80) * 0.72, two = main * 0.68, gap = 6;
    sofa(p, { ...a, type: "wooden-frame" }, 0, main, 3);
    sofa(p, { ...a, type: "wooden-frame" }, main + gap, two, 2);
    return;
  }
  const seats = seatsOver ?? (t === "loveseat" ? 2 : t === "recliner" ? 1 : t === "chesterfield" || t === "sofa-cum-bed" ? 1 : 3);
  const chester = t === "chesterfield";
  const wooden = t === "wooden-frame";
  const recl = t === "recliner";
  const lShape = t === "l-sofa";
  const armW = chester ? 9 : recl ? 8 : wooden ? 3 : t === "sofa-cum-bed" ? 4 : 6;
  const legH = chester ? 3 : wooden ? 7 : recl ? 1.5 : 4;
  // legs
  if (wooden) {
    p.rect(x0 + 1, 0, 2.4, H * 0.75, pal.wood).rect(x0 + W - 3.4, 0, 2.4, H * 0.75, pal.wood);
  } else if (chester) {
    for (const lx of [x0 + 3, x0 + W - 6]) p.rect(lx, 0, 3, legH, legC, 1.2);
  } else legs(p, x0, x0 + W, legH, 2.2, legC, 3);
  const baseY = legH;
  const seatTop = baseY + (wooden ? 9 : 12);
  const inner0 = x0 + armW;
  const innerW = W - armW * (lShape ? 1 : 2);
  // back
  const backTop = chester ? H - 1 : H;
  p.rect(lShape ? inner0 : inner0, seatTop - 2, innerW, backTop - seatTop + 2, fabDk, chester ? 2 : 3);
  if (chester) for (let yy = seatTop + 4; yy < backTop - 2; yy += 4) for (let xx = inner0 + 3; xx < inner0 + innerW - 2; xx += 5) p.circle(xx + (Math.round(yy) % 8 < 4 ? 0 : 2.5), yy, 0.45, shade(fabDk, -0.3));
  else {
    const n = Math.max(1, seats);
    const bw = innerW / n;
    for (let i = 0; i < n; i++) p.rect(inner0 + i * bw + 0.8, seatTop + 1, bw - 1.6, backTop - seatTop - (recl ? 1 : 2.5), fab, 3.5);
    if (recl) p.rect(inner0 + 3, backTop - 10, innerW - 6, 8, shade(fab, 0.08), 3);
  }
  // base and seats
  p.rect(x0 + (wooden ? 2 : 0), baseY, W - (wooden ? 4 : 0), seatTop - baseY, wooden ? pal.wood : fabDk, wooden ? 0.5 : 2);
  const sn = chester || t === "sofa-cum-bed" ? 1 : Math.max(1, seats);
  const sw = innerW / sn;
  for (let i = 0; i < sn; i++) p.rect(inner0 + i * sw + 0.4, seatTop - 1, sw - 0.8, 5.5, shade(fab, 0.06), 2);
  if (t === "sofa-cum-bed") p.line(inner0 + 2, seatTop + 2, inner0 + innerW - 2, seatTop + 2, ` stroke-dasharray="2 1.5"`);
  // arms
  const armTop = chester ? backTop : wooden ? seatTop + 9 : seatTop + (recl ? 10 : 8);
  const arm = (ax: number) => {
    if (wooden) {
      p.rect(ax, baseY, armW, armTop - baseY, pal.wood, 0.5);
      p.rect(ax - 0.5, armTop - 1.5, armW + 1, 1.5, pal.woodDk);
    } else p.rect(ax, baseY, armW, armTop - baseY, fab, chester ? 4 : 2.5);
    if (chester) p.circle(ax + armW / 2, armTop - 3, 2.2, shade(fab, -0.12));
  };
  arm(x0);
  if (!lShape) arm(x0 + W - armW);
  if (lShape) {
    const cw = W * 0.34;
    p.rect(x0 + W - cw, baseY, cw, seatTop - baseY + 3.5, shade(fab, 0.04), 2);
    p.line(x0 + W - cw, baseY + 2, x0 + W - cw, seatTop + 3, ` stroke-dasharray="1.5 1.5"`);
  }
  if (wooden) for (let i = 1; i < 4; i++) p.rect(x0 + 1 + i * 0.5, baseY + 2 + i * 2, 0.6, armTop - baseY - 4 - i * 2, pal.woodDk);
}

function wardrobe(p: Pen, a: ArtInput) {
  const { w: W, h: H, pal, type } = a;
  const almirah = type === "almirah";
  const doors = type === "wardrobe-4" ? 4 : type === "wardrobe-3" || type === "mirror-wardrobe" ? 3 : 2;
  const plinth = almirah ? 4 : 3;
  if (almirah) legs(p, 0, W, plinth, 3, pal.woodDk, 1);
  else p.rect(0.5, 0, W - 1, plinth, pal.woodDk);
  p.rect(0, plinth, W, H - plinth - (almirah ? 4 : 0), pal.wood, 0.4);
  if (almirah) p.rect(-2, H - 4, W + 4, 4, pal.woodDk, 0.5).rect(-1, H - 5.5, W + 2, 1.5, pal.wood);
  const top = H - (almirah ? 5 : 1);
  if (type === "sliding-wardrobe") {
    const dw = W / 2 + 1;
    p.rect(0.6, plinth + 0.6, dw, top - plinth - 1.2, pal.wood).rect(W - dw - 0.6, plinth + 0.6, dw, top - plinth - 1.2, shade(pal.wood, -0.06));
    p.line(0, top - 0.3, W, top - 0.3).line(0, plinth + 0.3, W, plinth + 0.3);
    p.rect(3, plinth + 10, 1, top - plinth - 20, pal.metal).rect(W - 4, plinth + 10, 1, top - plinth - 20, pal.metal);
    p.grain(1, plinth, dw, top - plinth, pal.woodDk, 5);
    return;
  }
  const dw = (W - 1) / doors;
  for (let i = 0; i < doors; i++) {
    const x = 0.5 + i * dw;
    const mirror = type === "mirror-wardrobe" && i === 1;
    p.rect(x + 0.3, plinth + 0.5, dw - 0.6, top - plinth - 1, mirror ? "#C9D3D6" : shade(pal.wood, i % 2 ? -0.03 : 0), 0.3);
    if (mirror) for (const s of [0.25, 0.45]) p.line(x + dw * s, top - 10, x + dw * (s + 0.3), top - 30, ` stroke="#fff" stroke-opacity=".8"`);
    else p.grain(x, plinth, dw, top - plinth, pal.woodDk, 3);
    if (almirah) {
      p.rect(x + 3, plinth + 6, dw - 6, (top - plinth) * 0.42, shade(pal.wood, -0.12), 2).rect(x + 3, plinth + (top - plinth) * 0.52, dw - 6, (top - plinth) * 0.4, shade(pal.wood, -0.12), 2);
    }
    const hx = i % 2 === 0 ? x + dw - 2.2 : x + 1.2;
    if (doors % 2 === 1 && i === doors - 1) p.rect(x + 1.2, plinth + (top - plinth) * 0.45, 1, 8, almirah ? "#B8903E" : pal.metal, 0.4);
    else p.rect(hx, plinth + (top - plinth) * 0.45, 1, 8, almirah ? "#B8903E" : pal.metal, 0.4);
  }
  if (almirah) p.circle(W / 2, plinth + (top - plinth) * 0.47, 0.9, "#B8903E");
}

function dining(p: Pen, a: ArtInput) {
  const { w: W, pal, type } = a;
  const H = 30;
  const seats = type === "dining-8" ? 8 : type === "dining-6" || type === "dining-marble" || type === "dining-bench" ? 6 : 4;
  const behind = Math.max(2, Math.floor(seats / 2) - (seats >= 6 ? 1 : 0));
  const chairW = 17;
  const span = W - 8;
  const gap = (span - behind * chairW) / (behind + 1);
  const chairFab = shade(pal.cover, -0.18);
  // chairs behind the table: backs rise above the top
  for (let i = 0; i < behind; i++) {
    const cx = 4 + gap + i * (chairW + gap);
    p.rect(cx, 30, 2, 13, pal.woodDk).rect(cx + chairW - 2, 30, 2, 13, pal.woodDk);
    p.rect(cx + 1, 34, chairW - 2, 9, type === "dining-bench" ? pal.wood : chairFab, 1.5);
    p.rect(cx + 0.5, 42.5, chairW - 1, 1.8, pal.wood, 0.8);
  }
  // end chairs in profile
  if (seats >= 6) {
    const side = (x: number, dir: 1 | -1) => {
      const bx = dir === 1 ? x : x - 16;
      p.rect(bx, 0, 1.6, 18, pal.woodDk).rect(bx + 14.4, 0, 1.6, 18, pal.woodDk);
      p.rect(bx - 0.5, 17, 17, 2.5, chairFab, 1);
      const back = dir === 1 ? bx : bx + 14.4;
      p.rect(back, 17, 1.8, 24, pal.woodDk, 0.6);
    };
    side(-20, 1);
    side(W + 20, -1);
  }
  // table
  const marble = type === "dining-marble";
  const fold = type === "dining-folding";
  p.rect(2, 0, 2.8, H - 2, pal.woodDk).rect(W - 4.8, 0, 2.8, H - 2, pal.woodDk);
  if (!fold) p.rect(4.8, H - 6, W - 9.6, 4, pal.wood);
  p.rect(-1, H - 2, W + 2, marble ? 1.8 : 2.2, marble ? "#ECEBE6" : pal.wood, 0.4);
  if (marble) p.path(`M${W * 0.15} ${-(H - 1.4)}q${W * 0.08} -0.6 ${W * 0.18} 0.2t${W * 0.2} -0.3M${W * 0.62} ${-(H - 0.8)}q${W * 0.1} -0.7 ${W * 0.2} 0.1`, "none", ` stroke="#9FA3A6" stroke-width=".35"`);
  else p.grain(0, H - 2, W, 2, pal.woodDk, 1);
  if (fold) p.line(W * 0.3, H - 2, W * 0.3, H, ` stroke-dasharray="0.6 0.6"`).line(W * 0.7, H - 2, W * 0.7, H, ` stroke-dasharray="0.6 0.6"`);
  if (type === "dining-bench") {
    const bw = W * 0.82;
    const bx = (W - bw) / 2;
    p.rect(bx + 2, 0, 2.4, 16, pal.woodDk).rect(bx + bw - 4.4, 0, 2.4, 16, pal.woodDk);
    p.rect(bx, 16, bw, 3, pal.wood, 0.5).rect(bx + 1, 19, bw - 2, 1.6, chairFab, 0.8);
  }
}

function mattress(p: Pen, a: ArtInput) {
  const { w: W, d: D, h: H, type } = a;
  const off = D * 0.32;
  const rise = D * 0.28;
  const cover = "#F3F1EB";
  // top face (oblique)
  p.poly([[0, H], [W, H], [W + off, H + rise], [off, H + rise]], cover);
  const q: string[] = [];
  for (let i = 1; i < 8; i++) {
    const t = i / 8;
    q.push(`M${f(W * t)} ${f(-H)}L${f(W * t + off)} ${f(-(H + rise))}`);
  }
  for (let j = 1; j < 4; j++) {
    const t = j / 4;
    q.push(`M${f(off * t)} ${f(-(H + rise * t))}L${f(W + off * t)} ${f(-(H + rise * t))}`);
  }
  p.path(q.join(""), "none", ` stroke-opacity=".25" stroke-width=".4"`);
  // side face
  p.poly([[W, 0], [W + off, rise], [W + off, H + rise], [W, H]], shade(cover, -0.1));
  // front face with layers
  const layers: [number, string][] =
    type === "mattress-memory" ? [[0.45, "#D7D9D2"], [0.55, "#A9BCC7"]]
    : type === "mattress-pocket" ? [[0.25, "#E6E4DD"], [0.55, "#F6F5F1"], [0.2, "#E6E4DD"]]
    : type === "mattress-latex" ? [[1, "#EADFB9"]]
    : type === "mattress-dual" ? [[0.5, "#C9CFC3"], [0.5, "#E9E3D2"]]
    : type === "mattress-coir" ? [[0.25, "#E7E5DE"], [0.5, "#9C7A55"], [0.25, "#E7E5DE"]]
    : type === "mattress-eurotop" ? [[0.6, "#ECEAE3"], [0.4, "#DCD8CE"]]
    : type === "mattress-kids" ? [[1, "#CFE0D8"]]
    : [[1, "#E2DCC9"]];
  let y = 0;
  for (const [frac, col] of layers) {
    p.rect(0, y, W, H * frac, col);
    y += H * frac;
  }
  if (type === "mattress-pocket" || type === "mattress-eurotop") for (let x = 3; x < W - 2; x += 4.2) p.ellipse(x, H * 0.5, 1.4, H * 0.2, "none", ` stroke-opacity=".45" stroke-width=".4"`);
  if (type === "mattress-latex") for (let x = 3; x < W - 2; x += 4) p.circle(x, H * 0.5, 0.5, "#C7B98C");
  if (type === "mattress-eurotop") p.rect(0.5, H, W - 1, 1.6, "#F7F6F2", 0.8);
  p.rect(0, H - 0.6, W, 0.6, "#2D3A55");
  p.rect(0, 0, W, 0.6, "#2D3A55");
}

function officeChair(p: Pen, a: ArtInput) {
  const { w: W, h: H, pal, type } = a;
  if (type === "chair-visitor") {
    const cw = (W - 4) / 2;
    for (const x0 of [0, cw + 4]) {
      p.rect(x0 + 2, 0, 1.5, 17, pal.metal).rect(x0 + cw - 3.5, 0, 1.5, 17, pal.metal);
      p.rect(x0 + 1, 17, cw - 2, 3, pal.fab, 1.2);
      p.rect(x0 + 2.5, 21, cw - 5, H - 22, pal.fab, 2).rect(x0 + 4, 21, 1, H - 24, pal.metal);
      p.rect(x0, 19, 2, 9, pal.metal, 0.6).rect(x0 + cw - 2, 19, 2, 9, pal.metal, 0.6);
    }
    return;
  }
  const cx = W / 2;
  // star base
  p.path(`M${f(cx)} ${f(-4.5)}L${f(1)} ${f(-1.8)}M${f(cx)} ${f(-4.5)}L${f(W - 1)} ${f(-1.8)}M${f(cx)} ${f(-4.5)}L${f(cx - 4)} ${f(-1.5)}M${f(cx)} ${f(-4.5)}L${f(cx + 4)} ${f(-1.5)}`, "none", ` stroke-width="1.6" stroke="${pal.metal}"`, [0, W, 5]);
  for (const x of [1.5, W - 1.5, cx - 4, cx + 4]) p.circle(x, 1, 1, "#222");
  p.rect(cx - 1, 4.5, 2, 12, "#9AA0A6");
  p.rect(cx - 2, 15, 4, 2.5, pal.metal, 0.6);
  // seat
  const seatY = 17.5;
  p.rect(2, seatY, W - 4, 3.5, pal.fab, 1.6);
  // back
  const mesh = type === "chair-mesh";
  const exec = type === "chair-executive";
  const gaming = type === "chair-gaming";
  const backTop = H - (exec || gaming || mesh ? 6 : 1);
  const bw = type === "chair-task" ? W - 9 : W - 6;
  const bx = (W - bw) / 2;
  p.rect(cx - 1, seatY + 2, 2, 5, pal.metal);
  p.rect(bx, seatY + 6, bw, backTop - seatY - 6, mesh ? "#3B3D42" : pal.fab, gaming ? 3 : 4);
  if (mesh) p.hatch(bx + 1, seatY + 7, bw - 2, backTop - seatY - 8, 1.2, "#C9CCD1", false);
  if (exec) for (let yy = seatY + 10; yy < backTop - 2; yy += 4.5) p.line(bx + 2, yy, bx + bw - 2, yy, ` stroke-opacity=".5"`);
  if (gaming) {
    p.rect(bx - 2, seatY + 14, 3, backTop - seatY - 18, pal.fab, 1.5).rect(bx + bw - 1, seatY + 14, 3, backTop - seatY - 18, pal.fab, 1.5);
    p.rect(cx - 1.5, seatY + 8, 3, backTop - seatY - 10, "#B23A2E", 1);
  }
  if (exec || gaming || mesh) p.rect(cx - bw * 0.3, backTop + 0.5, bw * 0.6, 5, mesh ? "#3B3D42" : pal.fab, 2);
  // arms
  if (type !== "chair-task") {
    for (const ax of [0.5, W - 3]) {
      p.rect(ax + 0.8, seatY + 1, 1, 6, pal.metal);
      p.rect(ax, seatY + 6.5, 2.5, 1.4, "#222", 0.6);
    }
  }
}

/** Generic cabinet: doors, drawers, glass, legs. */
function cabinet(p: Pen, x0: number, W: number, H: number, pal: Pal, o: { doors?: number; drawers?: number; glass?: boolean; legs?: number; open?: boolean } = {}) {
  const legH = o.legs ?? 0;
  if (legH) legs(p, x0, x0 + W, legH, 1.6, pal.woodDk, 1.5);
  else p.rect(x0 + 0.5, 0, W - 1, 2, pal.woodDk);
  const y0 = legH || 2;
  p.rect(x0, y0, W, H - y0, pal.wood, 0.4);
  p.grain(x0, y0, W, H - y0, pal.woodDk, 3);
  let top = H - 1;
  const drawers = o.drawers ?? 0;
  for (let i = 0; i < drawers; i++) {
    const dh = Math.min(7, (H - y0) * 0.22);
    p.rect(x0 + 1, top - dh, W - 2, dh - 0.6, shade(pal.wood, -0.06), 0.4);
    p.rect(x0 + W / 2 - 2.5, top - dh / 2 - 0.4, 5, 0.9, pal.woodDk, 0.4);
    top -= dh;
  }
  const doors = o.doors ?? 0;
  if (doors) {
    const dw = (W - 2) / doors;
    for (let i = 0; i < doors; i++) {
      const x = x0 + 1 + i * dw;
      p.rect(x + 0.3, y0 + 1, dw - 0.6, top - y0 - 1.5, o.glass ? "#CFDADB" : shade(pal.wood, -0.04), 0.4);
      if (o.glass) p.line(x + dw * 0.3, top - 3, x + dw * 0.6, top - 9, ` stroke="#fff"`);
      p.rect(i % 2 ? x + 1 : x + dw - 2, (y0 + top) / 2 - 2, 0.8, 4, pal.woodDk, 0.3);
    }
  } else if (o.open) {
    const n = Math.max(1, Math.round((top - y0) / 11));
    for (let i = 1; i < n; i++) p.rect(x0 + 1, y0 + ((top - y0) * i) / n, W - 2, 0.9, pal.woodDk);
  }
}

function table(p: Pen, x0: number, W: number, H: number, pal: Pal, o: { round?: boolean; shelf?: boolean; drawer?: boolean; marble?: boolean } = {}) {
  p.rect(x0 + 1.5, 0, 2, H - 1.5, pal.woodDk).rect(x0 + W - 3.5, 0, 2, H - 1.5, pal.woodDk);
  if (o.shelf) p.rect(x0 + 2, H * 0.25, W - 4, 1.4, pal.wood);
  if (o.drawer) p.rect(x0 + 3.5, H - 6, W - 7, 4.5, shade(pal.wood, -0.06), 0.4).rect(x0 + W / 2 - 2, H - 4, 4, 0.8, pal.woodDk);
  p.rect(x0 - (o.round ? 0 : 0.5), H - 1.8, W + (o.round ? 0 : 1), 1.8, o.marble ? "#ECEBE6" : pal.wood, o.round ? 0.9 : 0.3);
}

function books(p: Pen, x: number, y: number, w: number, seed: number) {
  const cols = ["#7E3B2D", "#2C3D63", "#C7972B", "#4E6B52", "#E5DFCF", "#8B8F94"];
  let cx = x;
  let i = 0;
  while (cx < x + w - 1.5) {
    const bw = 1 + rand(seed + i) * 1.2;
    const bh = 6 + rand(seed + i * 3) * 3;
    if (cx + bw > x + w) break;
    p.rect(cx, y, bw, bh, cols[Math.floor(rand(seed + i * 5) * cols.length)]);
    cx += bw + 0.15;
    i++;
    if (rand(seed + i * 11) > 0.82) cx += 3;
  }
}

function decor(p: Pen, a: ArtInput) {
  const { w: W, h: H, pal, type } = a;
  const honey = { ...pal, wood: "#B98A55", woodDk: shade("#B98A55", -0.35) };
  switch (type) {
    case "cane-chair": {
      const cane = "#D9B77A";
      p.rect(2, 0, 1.8, 16, honey.woodDk).rect(W - 3.8, 0, 1.8, 16, honey.woodDk);
      p.path(`M3 ${-15}V${-(H - 2)}Q${W / 2} ${-(H + 3)} ${W - 3} ${-(H - 2)}V${-15}Z`, cane, "", [3, W - 3, H + 1]);
      p.hatch(4, 16, W - 8, H - 20, 1.4, honey.woodDk);
      p.rect(1, 13, W - 2, 3.5, cane, 1.5);
      p.path(`M0 ${-13}Q0 ${-24} 6 ${-24}M${W} ${-13}Q${W} ${-24} ${W - 6} ${-24}`, "none", ` stroke-width="1.6" stroke="${honey.woodDk}"`);
      return;
    }
    case "bookshelf": {
      const bamboo = { ...pal, wood: "#C9A867", woodDk: "#8C7240" };
      p.rect(0, 0, 1.4, H, bamboo.woodDk).rect(W - 1.4, 0, 1.4, H, bamboo.woodDk);
      const n = 5;
      for (let i = 0; i < n; i++) {
        const y = 2 + ((H - 4) * i) / (n - 1);
        p.rect(0, y, W, 1.2, bamboo.wood);
        if (i < n - 1) books(p, 2, y + 1.2, W - 4, i * 13 + (a.seed ?? 1));
      }
      return;
    }
    case "side-table": {
      const r = "#C39A5E";
      p.path(`M${W * 0.25} 0Q${W * 0.5} ${-H * 0.5} ${W * 0.25} ${-(H - 2)}H${W * 0.75}Q${W * 0.5} ${-H * 0.5} ${W * 0.75} 0Z`, r, "", [W * 0.25, W * 0.75, H]);
      p.hatch(W * 0.32, 1, W * 0.36, H - 4, 1.1, "#7B5A2E");
      p.ellipse(W / 2, H - 1, W / 2, 1.4, shade(r, 0.1));
      return;
    }
    case "quilt":
    case "dohar": {
      const base = type === "quilt" ? "#F0E7D6" : "#EAF0F2";
      const ink = type === "quilt" ? "#A23B2B" : "#2C4B7A";
      const lw = 30, lh = 4;
      for (let i = 0; i < 3; i++) {
        const y = i * (lh + 0.3);
        p.rect(i * 0.8, y, lw - i * 0.8, lh, base, 1.6);
        for (let x = 2.5 + i; x < lw - 2; x += 3.2) p.circle(x, y + lh / 2, 0.55, ink);
      }
      p.rect(0, 0, lw, 0.6, ink);
      return;
    }
    case "cushions": {
      const v = "#2E6B66";
      p.rect(0, 0, 16, 16, v, 3).rect(10, 0, 16, 15, "#C7972B", 3);
      p.line(1, 8, 15, 8, ` stroke-opacity=".3"`).line(11, 7.5, 25, 7.5, ` stroke-opacity=".3"`);
      return;
    }
    case "floor-lamp": {
      p.path(`M${W / 2} ${-(H - 16)}L2 0M${W / 2} ${-(H - 16)}L${W - 2} 0M${W / 2} ${-(H - 16)}L${W / 2} 0`, "none", ` stroke-width="1.4" stroke="${honey.woodDk}"`, [2, W - 2, H - 16]);
      p.poly([[W * 0.12, H - 16], [W * 0.88, H - 16], [W * 0.75, H], [W * 0.25, H]], "#EFE6D3");
      p.ellipse(W / 2, H - 16.5, W * 0.3, 0.8, "#F7D98A", ` fill-opacity=".8"`);
      return;
    }
    case "table-lamp": {
      const brass = "#B8903E";
      p.ellipse(5, 0.8, 4.5, 0.8, brass);
      p.path(`M5 -1C2 -4 8 -6 5 -9C3 -11 7 -12 5 -13`, "none", ` stroke-width="1.6" stroke="${brass}"`, [2, 8, 13]);
      p.poly([[0.5, 12.5], [9.5, 12.5], [8, 18], [2, 18]], "#EFE6D3");
      return;
    }
    case "wall-shelf": {
      p.rect(0, 10, 30, 1.8, pal.wood).rect(1, 6, 1, 4, pal.woodDk).rect(28, 6, 1, 4, pal.woodDk);
      p.rect(4, 11.8, 4, 4.5, "#4E6B52", 1).ellipse(6, 18, 3, 2.2, "#5F8A5C");
      books(p, 14, 11.8, 9, 5);
      p.circle(25, 13.5, 1.7, "#B8903E");
      return;
    }
    case "mirror": {
      p.path(`M0 0V${-24}Q12 ${-38} 24 ${-24}V0Z`, pal.woodDk, "", [0, 24, 31]);
      p.path(`M2.5 -2.5V${-23.5}Q12 ${-34.5} 21.5 ${-23.5}V-2.5Z`, "#CBD6D8");
      p.line(6, -8, 12, -20, ` stroke="#fff"`).line(9, -6, 15, -18, ` stroke="#fff" stroke-opacity=".6"`);
      for (let i = 0; i < 9; i++) p.circle(1.2 + i * 2.7, 1.1, 0.6, "#B8903E");
      return;
    }
    case "coffee-table": {
      const mango = { ...pal, wood: "#A97A48", woodDk: shade("#A97A48", -0.35) };
      return table(p, 0, W, H, mango, { shelf: true });
    }
    case "nesting-tables": {
      const sizes: [number, number][] = [[W, H], [W * 0.82, H * 0.86], [W * 0.66, H * 0.72]];
      sizes.forEach(([w, h], i) => table(p, i * 5, w, h, { ...pal, wood: shade("#9B6B3E", i * 0.08), woodDk: shade("#9B6B3E", -0.35) }));
      return;
    }
    case "shoe-rack": {
      cabinet(p, 0, W, H, pal, { open: true, legs: 2 });
      for (let t = 0; t < 3; t++) for (let i = 0; i < 3; i++) p.rect(3 + i * 9, 3 + t * 9.5, 6, 2.5, ["#2C2D31", "#A4532C", "#8B8F94"][(i + t) % 3], 1.2);
      return;
    }
    case "pouffe": {
      p.rect(0, 0, W, H, "#C7A46B", 4);
      p.hatch(1, 1, W - 2, H - 2, 1.6, "#7B5A2E");
      p.ellipse(W / 2, H, W / 2, 1.6, "#D6B784");
      return;
    }
    case "tv-unit":
      return cabinet(p, 0, W, H, pal, { doors: 2, drawers: 1, legs: 3 });
    case "console":
      return table(p, 0, W, H, pal, { drawer: true, shelf: true });
    case "bar-cabinet": {
      cabinet(p, 0, W, H, pal, { doors: 2, glass: true, legs: 4 });
      for (let i = 0; i < 4; i++) p.rect(4 + i * 7.5, H * 0.55, 2, 8, ["#3E5F3B", "#7A2A22", "#C7972B", "#2C3D63"][i], 0.8);
      return;
    }
    case "study-table":
      return table(p, 0, W, H, pal, { drawer: true, shelf: true });
    case "rug": {
      p.poly([[6, 0], [W - 6, 0], [W - 18, 16], [18, 16]], "#C9A877");
      for (let i = 1; i < 6; i++) {
        const t = i / 6;
        p.line(6 + 12 * t, 16 * t, W - 6 - 12 * t, 16 * t, ` stroke="#8C6B3E" stroke-opacity=".6"`);
      }
      for (let x = 7; x < W - 6; x += 2) p.line(x, 0, x, -1.2, ` stroke-width=".4"`);
      return;
    }
    case "bedside": {
      cabinet(p, 0, 18, 22, pal, { drawers: 2, legs: 4 });
      cabinet(p, 24, 18, 22, pal, { drawers: 2, legs: 4 });
      return;
    }
    default:
      return cabinet(p, 0, W, H, pal, { doors: 2, legs: 4 });
  }
}

function custom(p: Pen, a: ArtInput) {
  const { pal, type } = a;
  switch (type) {
    case "kitchen": {
      const W = 96;
      for (let i = 0; i < 4; i++) cabinet(p, i * 24, 24, 34, pal, { doors: 1, drawers: i === 1 ? 2 : 0 });
      p.rect(-1, 34, W + 2, 1.6, "#3D3F43");
      // wall cabinets
      for (let i = 0; i < 4; i++) {
        p.rect(i * 24 + 0.5, 54, 23, 24, shade(pal.wood, -0.04), 0.4);
        p.rect(i * 24 + 21, 58, 0.8, 4, pal.woodDk);
      }
      return;
    }
    case "wardrobe-custom":
      return wardrobe(p, { ...a, type: "wardrobe-4", w: 72, h: 96 });
    case "mandir": {
      const W = a.w, H = a.h;
      cabinet(p, 0, W, H * 0.45, pal, { doors: 2, legs: 0 });
      p.rect(0, H * 0.45, 2, H * 0.32, pal.wood).rect(W - 2, H * 0.45, 2, H * 0.32, pal.wood);
      p.rect(2, H * 0.45, W - 4, H * 0.32, "#F3E6C6");
      p.path(`M${W * 0.06} ${-(H * 0.77)}Q${W / 2} ${-(H * 1.02)} ${W * 0.94} ${-(H * 0.77)}Z`, pal.wood, "", [0, W, H]);
      p.circle(W / 2, H * 0.97, 1.4, "#B8903E");
      for (const x of [W * 0.3, W * 0.7]) {
        p.line(x, H * 0.77, x, H * 0.7, ` stroke="#B8903E"`);
        p.circle(x, H * 0.69, 1, "#B8903E");
      }
      p.ellipse(W / 2, H * 0.5, 2, 2.6, "#E0A228");
      return;
    }
    case "dressing": {
      const W = a.w, H = a.h;
      cabinet(p, 0, W, 30, pal, { drawers: 2, doors: 2, legs: 4 });
      p.rect(W * 0.2, 30, W * 0.6, H - 30, pal.woodDk, 2);
      p.rect(W * 0.2 + 1.5, 31.5, W * 0.6 - 3, H - 33, "#CBD6D8", 1.5);
      p.line(W * 0.35, H - 8, W * 0.45, H - 20, ` stroke="#fff"`);
      return;
    }
    case "dining-table":
      return table(p, 0, a.w, a.h, pal);
    case "workstation": {
      table(p, 0, a.w, a.h, pal, { drawer: true });
      p.rect(2, a.h, a.w - 4, 14, "#7D8C9A", 1);
      return;
    }
    case "crockery": {
      const W = a.w, H = a.h;
      cabinet(p, 0, W, H * 0.45, pal, { doors: 2, drawers: 1, legs: 3 });
      p.rect(0, H * 0.45, W, H * 0.55, pal.wood, 0.4);
      const dw = (W - 2) / 2;
      for (let i = 0; i < 2; i++) p.rect(1.3 + i * dw, H * 0.45 + 1, dw - 0.6, H * 0.55 - 2, "#CFDADB", 0.4);
      for (let i = 0; i < 6; i++) p.circle(5 + i * 7.5, H * 0.66, 2.4, "#F4F2EC");
      p.rect(2, H * 0.75, W - 4, 0.8, pal.woodDk);
      return;
    }
    case "panelling": {
      const W = 96, H = 96;
      for (let x = 0; x < W; x += 4) p.rect(x, 0, 3.6, H, shade(pal.wood, (x / 4) % 2 ? -0.05 : 0.02), 0.6);
      return;
    }
    case "bunk-bed":
      return bunk(p, { ...a, w: 78, h: 64 });
    case "panel-bed":
      return bed(p, { ...a, w: a.w, type: "panel-bed" });
    case "sofa-3":
      return sofa(p, { ...a, type: "sofa-3" });
    case "tv-unit":
    case "study-table":
    case "shoe-rack":
    case "bookshelf":
      return decor(p, a);
    default:
      return cabinet(p, 0, a.w, a.h, pal, { doors: 2, drawers: 1, legs: 4 });
  }
}

/** Display size for items whose catalogue size is a pricing unit (per running foot / per sq ft). */
export function displayDims(type: string, w: number, d: number, h: number): { w: number; d: number; h: number } {
  if (type === "kitchen") return { w: 96, d: 24, h: 78 };
  if (type === "panelling") return { w: 96, d: 1, h: 96 };
  if (type === "wardrobe-custom") return { w: 72, d: 24, h: 96 };
  if (type === "bunk-bed") return { w: 78, d: 40, h: 64 };
  if (type === "sofa-set") return { w: 162, d, h };
  if (type === "wooden-sofa") return { w: 98, d, h };
  return { w, d, h };
}

function drawFront(p: Pen, a: ArtInput) {
  const t = a.type;
  if (/bed$/.test(t) && t !== "sofa-cum-bed") return t === "bunk-bed" || a.name?.startsWith("Custom") ? custom(p, a) : bed(p, a);
  if (/sofa|loveseat|chesterfield|recliner/.test(t)) return sofa(p, a);
  if (/^wardrobe-[234]$|sliding-wardrobe|mirror-wardrobe|almirah/.test(t)) return wardrobe(p, a);
  if (/^dining-/.test(t) && t !== "dining-table") return dining(p, a);
  if (/^mattress/.test(t)) return mattress(p, a);
  if (/^chair-/.test(t)) return officeChair(p, a);
  if (["kitchen", "wardrobe-custom", "mandir", "dressing", "dining-table", "workstation", "crockery", "panelling", "cabinet"].includes(t)) return custom(p, a);
  return decor(p, a);
}

/* ───────────── plan view (top) ───────────── */

function drawPlan(p: Pen, a: ArtInput) {
  const { w: W, d: D, pal, type: t } = a;
  // plan: y runs from the wall (0) towards the room; drawn with "floor-up" y = DD - y
  let DD = D;
  const R = (x: number, y: number, w: number, h: number, fill: string, rx = 0, extra = "") => p.rect(x, DD - y - h, w, h, fill, rx, extra);
  if (/bed$/.test(t) && t !== "sofa-cum-bed") {
    R(0, 0, W, D, pal.wood, 1);
    R(2, 3, W - 4, D - 5, "#F3F1EC", 2);
    const pw = Math.min(26, (W - 12) / 2);
    R(5, 5, pw, 12, "#FFFFFF", 3);
    R(W - 5 - pw, 5, pw, 12, "#FFFFFF", 3);
    R(2, D * 0.45, W - 4, D * 0.55 - 2, shade(pal.cover, -0.06), 2);
    return;
  }
  if (/sofa|loveseat|chesterfield|recliner/.test(t)) {
    if (t === "l-sofa") {
      p.poly([[0, D], [W, D], [W, 0], [W - W * 0.34, 0], [W - W * 0.34, D - 34], [0, D - 34]], pal.fabDk);
      R(6, 8, W - W * 0.34 - 6, 26, pal.fab, 2);
      R(W - W * 0.34 + 1, 8, W * 0.34 - 7, D - 9, pal.fab, 2);
    } else {
      R(0, 0, W, D, pal.fabDk, 3);
      R(6, 9, W - 12, D - 11, pal.fab, 2);
    }
    return;
  }
  if (/^wardrobe|almirah|sliding|mirror-wardrobe/.test(t)) {
    R(0, 0, W, D, pal.wood);
    if (t !== "sliding-wardrobe") {
      const doors = t === "wardrobe-4" ? 4 : t === "wardrobe-2" || t === "almirah" ? 2 : 3;
      const dw = W / doors;
      for (let i = 0; i < doors; i++) {
        const hx = i % 2 === 0 ? i * dw : (i + 1) * dw;
        const sx = i % 2 === 0 ? 1 : -1;
        p.down = Math.max(p.down, dw);
        p.path(`M${f(hx)} ${f(-0)}L${f(hx)} ${f(dw)}`, "none", ` stroke-dasharray="1.5 1.5" stroke-opacity=".6"`);
        p.path(`M${f(hx)} ${f(dw)}A${f(dw)} ${f(dw)} 0 0 ${sx > 0 ? 0 : 1} ${f(hx + sx * dw)} 0`, "none", ` stroke-dasharray="1.5 1.5" stroke-opacity=".6"`, [Math.min(hx, hx + sx * dw), Math.max(hx, hx + sx * dw), 0]);
      }
    }
    return;
  }
  if (/^dining-/.test(t)) {
    const seats = t === "dining-8" ? 8 : t === "dining-4" || t === "dining-folding" ? 4 : 6;
    const per = Math.floor((seats - (seats >= 6 ? 2 : 0)) / 2);
    const ty = 20;
    DD = D + 40;
    R(0, ty, W, D, pal.wood, 1);
    for (let i = 0; i < per; i++) {
      const cx = ((i + 0.5) * W) / per - 8;
      R(cx, ty - 18, 16, 16, shade(pal.cover, -0.18), 2);
      R(cx, ty + D + 2, 16, 16, shade(pal.cover, -0.18), 2);
    }
    if (seats >= 6) {
      R(-18, ty + D / 2 - 8, 16, 16, shade(pal.cover, -0.18), 2);
      R(W + 2, ty + D / 2 - 8, 16, 16, shade(pal.cover, -0.18), 2);
    }
    return;
  }
  if (t === "side-table" || t === "pouffe") {
    p.ellipse(W / 2, D / 2, W / 2, D / 2, t === "pouffe" ? "#C7A46B" : "#C39A5E");
    return;
  }
  if (/^chair-|cane-chair/.test(t)) {
    R(0, 0, W, D, pal.fab ?? "#555", 4);
    R(3, D * 0.3, W - 6, D * 0.65, shade(pal.fab, 0.1), 3);
    return;
  }
  R(0, 0, W, D, /^mattress/.test(t) ? "#F3F1EB" : pal.wood, 1);
}

/* ───────────── dimension lines ───────────── */

function dims(p: Pen, x0: number, x1: number, topY: number, a: { w: number; h: number; d: number }, label: (n: number) => string, s: number, plan = false, base = 0) {
  const ink = "#22407A";
  const off = 6 * s;
  const fs = 5.2 * s;
  const yb = base + off;
  const st = ` stroke="${ink}" stroke-width="${f(0.9 * s)}"`;
  const tick = (x: number, y: number, vertical: boolean) =>
    vertical ? `<line x1="${f(x - 1.6 * s)}" y1="${f(y)}" x2="${f(x + 1.6 * s)}" y2="${f(y)}"${st}/>` : `<line x1="${f(x)}" y1="${f(y - 1.6 * s)}" x2="${f(x)}" y2="${f(y + 1.6 * s)}"${st}/>`;
  const out: string[] = [];
  // width below
  out.push(`<line x1="${f(x0)}" y1="${f(yb)}" x2="${f(x1)}" y2="${f(yb)}"${st}/>`, tick(x0, yb, false), tick(x1, yb, false));
  out.push(`<text x="${f((x0 + x1) / 2)}" y="${f(yb + fs * 1.25)}" font-size="${f(fs)}" text-anchor="middle" fill="${ink}" stroke="none">${plan ? "W " : ""}${label(a.w)}</text>`);
  // height (or depth) right
  const xr = x1 + off;
  out.push(`<line x1="${f(xr)}" y1="${f(-topY)}" x2="${f(xr)}" y2="0"${st}/>`, tick(xr, -topY, true), tick(xr, 0, true));
  out.push(`<text x="${f(xr + fs * 0.6)}" y="${f(-topY / 2)}" font-size="${f(fs)}" fill="${ink}" stroke="none" dominant-baseline="middle">${plan ? "D " : "H "}${label(plan ? a.d : a.h)}</text>`);
  p.out.push(`<g class="dim">${out.join("")}</g>`);
}

const defaultLabel = (n: number) => `${Math.round(n)}″ / ${Math.round(n * 2.54)} cm`;

/** Renders an SVG element (string) for a product drawing. */
export function renderArt(input: ArtInput, opts: ArtOptions = {}): { svg: string; viewBox: string; width: number; height: number } {
  const view = opts.view ?? "front";
  const disp = displayDims(input.type, input.w, input.d, input.h);
  const a: ArtInput = { ...input, ...disp };
  const pen = new Pen(!!opts.draw, input.seed ?? 7);
  if (view === "plan") drawPlan(pen, a);
  else drawFront(pen, a);
  const b = pen.box;
  if (!Number.isFinite(b.minX)) b.minX = 0;
  if (!Number.isFinite(b.maxX)) b.maxX = a.w;
  const contentW = b.maxX - b.minX;
  const contentH = Math.max(b.maxY, 1);
  const scale = Math.max(contentW, contentH * 1.3) / 100;
  const measured = view === "measured" || view === "plan";
  if (measured) dims(pen, view === "plan" ? 0 : Math.max(b.minX, 0), view === "plan" ? a.w : Math.min(b.maxX, Math.max(a.w, b.maxX)), view === "plan" ? a.d : contentH, { w: a.w, h: a.h, d: a.d }, opts.label ?? defaultLabel, scale, view === "plan", pen.down);
  if (opts.tight) {
    const pad = scale * 1.5;
    const sw0 = Math.max(contentW, contentH) / 300;
    return {
      svg: `<g stroke="${input.pal.line ?? LINE}" stroke-width="${f(sw0)}" stroke-linejoin="round" stroke-linecap="round">${pen.out.join("")}</g>`,
      viewBox: `${f(b.minX - pad)} ${f(-contentH - pad)} ${f(contentW + 2 * pad)} ${f(contentH + 2 * pad)}`,
      width: contentW + 2 * pad,
      height: contentH + 2 * pad,
    };
  }
  const mx = contentW * 0.12 + (measured ? 34 * scale : 4 * scale);
  const mTop = contentH * 0.14 + 3 * scale;
  const mBottom = pen.down + (measured ? 16 * scale : 6 * scale);
  let vbX = b.minX - mx * (measured ? 0.6 : 1);
  let vbW = contentW + mx * (measured ? 1.6 : 2);
  let vbY = -contentH - mTop;
  let vbH = contentH + mTop + mBottom;
  const aspect = opts.aspect ?? 4 / 3;
  if (vbW / vbH < aspect) {
    const nw = vbH * aspect;
    vbX -= (nw - vbW) / 2;
    vbW = nw;
  } else {
    const nh = vbW / aspect;
    vbY -= (nh - vbH) * 0.62;
    vbH = nh;
  }
  const sw = vbW / 340;
  const shadow = opts.shadow !== false && view !== "plan" ? `<ellipse cx="${f((b.minX + b.maxX) / 2)}" cy="${f(sw * 1.5)}" rx="${f(contentW * 0.56)}" ry="${f(Math.max(contentH * 0.035, sw * 3))}" fill="#1d2433" fill-opacity=".09"/>` : "";
  const body = measured && view === "measured" ? `<g opacity="${opts.solid ? 1 : 0.38}">${pen.out.filter((s) => !s.startsWith('<g class="dim">')).join("")}</g>${pen.out.filter((s) => s.startsWith('<g class="dim">')).join("")}` : pen.out.join("");
  const viewBox = `${f(vbX)} ${f(vbY)} ${f(vbW)} ${f(vbH)}`;
  const svg = `${shadow}<g stroke="${input.pal.line ?? LINE}" stroke-width="${f(sw)}" stroke-linejoin="round" stroke-linecap="round">${body}</g>`;
  return { svg, viewBox, width: vbW, height: vbH };
}
