import type { Product, Variant } from "./catalog-model";
import { pickVariant } from "./catalog-model";

export type RoomDef = {
  slug: string;
  title: string;
  hindi: string;
  blurb: string;
  intro: string;
  wall: string;
  floor: string;
  /** Pieces in the scene, left to right; each picks the best product of a type. */
  pieces: { types: string[]; prefer?: RegExp; finish?: RegExp }[];
  tips: string[];
};

export const ROOMS: RoomDef[] = [
  {
    slug: "living-room",
    title: "A living room for the whole family",
    hindi: "बैठक",
    blurb: "A deep sofa, a mango wood table and a rug that takes chai spills.",
    intro: "Indian living rooms do double duty: guests in the evening, homework in the afternoon. We started with a 3-seater sized for a 12 ft wall, kept 36 in free to walk, and put the TV unit on the wall opposite.",
    wall: "#DCE1D8",
    floor: "#C9B89B",
    pieces: [{ types: ["floor-lamp"] }, { types: ["sofa-3"], prefer: /avadh/i }, { types: ["coffee-table"] }, { types: ["pouffe"] }, { types: ["tv-unit"], prefer: /sheesham/i }],
    tips: ["Leave 16–18 in between the sofa and the coffee table.", "A 5 × 7 ft rug should sit under the front legs of the sofa.", "Choose leatherette or chenille if you have small children."],
  },
  {
    slug: "bedroom",
    title: "A calm sheesham bedroom",
    hindi: "शयनकक्ष",
    blurb: "A king bed with hydraulic storage, a three-door wardrobe and bedside tables.",
    intro: "Storage is what Kanpur bedrooms run out of first. A hydraulic bed swallows quilts and suitcases, and a three-door wardrobe fits a 5 ft wall with room for the doors to open.",
    wall: "#E3E1D6",
    floor: "#B79C77",
    pieces: [{ types: ["wardrobe-3"], finish: /walnut/i }, { types: ["bedside"] }, { types: ["storage-bed"], prefer: /rajwada/i }, { types: ["table-lamp"] }],
    tips: ["Keep 24 in free on both sides of the bed.", "Hinged doors need about 22 in in front to open.", "A king bed needs a 78 × 72 in mattress."],
  },
  {
    slug: "dining-room",
    title: "Sunday lunch for six",
    hindi: "भोजन कक्ष",
    blurb: "A six-seater in walnut sheesham with a crockery unit for the good plates.",
    intro: "A six-seater (84 × 36 in) needs about 13 × 9 ft so chairs can pull out. Add a crockery unit on the long wall and a console by the door.",
    wall: "#DEE3DD",
    floor: "#C2AE8E",
    pieces: [{ types: ["crockery"] }, { types: ["dining-6"], finish: /walnut/i }, { types: ["console"] }],
    tips: ["Keep 36 in from the table edge to the wall.", "Marble tops need coasters for hot dishes.", "Benches tuck under the table when not in use."],
  },
  {
    slug: "study",
    title: "A work-from-home corner",
    hindi: "पढ़ाई",
    blurb: "An ergonomic mesh chair, a study table with a drawer and shelves for files.",
    intro: "A good chair matters more than a big desk. Put the desk by a window, the bookshelf within reach and a lamp for the evenings.",
    wall: "#E1E4DD",
    floor: "#BFA98A",
    pieces: [{ types: ["bookshelf"], prefer: /bamboo/i }, { types: ["study-table"], prefer: /^study/i }, { types: ["chair-mesh"] }, { types: ["floor-lamp"] }],
    tips: ["Desk height of 29–30 in suits most adults.", "The top of the screen should be at eye level.", "Mesh backs stay cool in summer."],
  },
  {
    slug: "kids-room",
    title: "A kids' room that grows with them",
    hindi: "बच्चों का कमरा",
    blurb: "A single bed, a study table and a two-door wardrobe in light honey.",
    intro: "Kids' rooms are small and busy. A single bed against the wall leaves floor to play on, and a study table can come later.",
    wall: "#E4E2D8",
    floor: "#C7B08B",
    pieces: [{ types: ["wardrobe-2"], finish: /white/i }, { types: ["kids-bed"] }, { types: ["study-table"], prefer: /^study/i }, { types: ["shoe-rack"], prefer: /3-tier/i }],
    tips: ["Single beds need a 72 × 36 in mattress.", "Rounded corners and wall-fixed wardrobes are safer.", "Low shelves let children tidy up themselves."],
  },
  {
    slug: "pooja-and-storage",
    title: "Pooja corner and storage",
    hindi: "पूजा घर",
    blurb: "A made-to-order mandir, a sheesham almirah and a carved mirror.",
    intro: "Our carpenters build mandirs to your wall and ceiling height, with a drawer for diyas and a cupboard below. An almirah with a locker completes the corner.",
    wall: "#E6E1D3",
    floor: "#B99D78",
    pieces: [{ types: ["almirah"] }, { types: ["mandir"] }, { types: ["mirror"] }],
    tips: ["Tell us the ceiling height so the shikhar clears it.", "Mandirs are made to order in about 20 days.", "Sheesham darkens a little with age; that is normal."],
  },
];

export function roomPieces(room: RoomDef, all: Product[]): { product: Product; variant: Variant }[] {
  const out: { product: Product; variant: Variant }[] = [];
  for (const piece of room.pieces) {
    const cands = all.filter((p) => piece.types.includes(p.type));
    const p = cands.find((x) => piece.prefer?.test(x.name)) ?? cands.find((x) => x.bestseller) ?? cands[0];
    if (!p) continue;
    const v = (piece.finish && p.variants.find((x) => piece.finish!.test(`${x.finishLabel} ${x.name}`))) || pickVariant(p);
    out.push({ product: p, variant: v });
  }
  return out;
}
