/**
 * Business details for the fictional demo brand. Every value marked DEMO is a placeholder the owner
 * must replace before real customers (see README → What the owner must do).
 */

export const SITE = {
  name: "Darukala Furniture",
  short: "Darukala",
  tagline: "Furniture made to measure in Kanpur",
  url: (process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000")).replace(/\/$/, ""),
  legalName: "Darukala Furniture (DEMO business)",
  gstin: "09AAAAA0000A1Z5",
  phone: "+91 90000 10001",
  phoneHref: "tel:+919000010001",
  whatsapp: "919000010001",
  email: "care@darukala.demo",
  upiId: "darukala@demoupi",
  countryOfOrigin: "India",
  manufacturer: "Darukala Furniture, Panki Workshop & Godown, Kanpur 208020, Uttar Pradesh",
  grievance: { name: "Ritu Awasthi (DEMO)", designation: "Grievance Officer", email: "grievance@darukala.demo", phone: "+91 90000 10009", hours: "Mon–Sat, 10:00–18:00 IST" },
  nodal: { name: "Anil Saxena (DEMO)", email: "nodal@darukala.demo" },
  demo: true,
} as const;

export type StoreLocation = {
  id: string;
  name: string;
  kind: string;
  address: string[];
  pincode: string;
  hours: string;
  phone: string;
  lat: number;
  lng: number;
  what: string[];
};

export const STORES: StoreLocation[] = [
  {
    id: "mall-road",
    name: "Mall Road Showroom",
    kind: "Showroom",
    address: ["14/112 Mall Road", "Civil Lines, Kanpur", "Uttar Pradesh 208001"],
    pincode: "208001",
    hours: "Every day 10:30–20:30 (Tuesday 13:00–20:30)",
    phone: "+91 90000 10001",
    lat: 26.4672,
    lng: 80.3474,
    what: ["Sofas, beds, dining and wardrobes on display", "Fabric and finish swatches", "EMI and old-furniture exchange desk", "Design consultation for made-to-order pieces"],
  },
  {
    id: "panki",
    name: "Panki Workshop & Godown",
    kind: "Workshop",
    address: ["Plot C-21, Site 2, Panki Industrial Area", "Kanpur", "Uttar Pradesh 208022"],
    pincode: "208022",
    hours: "Mon–Sat 09:30–18:30 (visits by appointment)",
    phone: "+91 90000 10002",
    lat: 26.4693,
    lng: 80.2486,
    what: ["Our carpenters, polishers and upholsterers", "Timber and board store", "Finished-goods godown and dispatch", "See your made-to-order piece before it is polished"],
  },
];

export type CategoryMeta = { order: number; title: string; hindi: string; blurb: string; intro: string; guide: { q: string; a: string }[] };

export const CATEGORY_META: Record<string, CategoryMeta> = {
  sofas: {
    order: 1,
    title: "Sofas",
    hindi: "सोफ़ा",
    blurb: "3-seaters, L-shapes, sofa sets, recliners and sofa-cum-beds.",
    intro: "Rubberwood frames dried in the kiln, HR foam seats and fabrics you can touch at Mall Road. Most sofas are in stock; any of them can be made in your size and fabric in about two weeks.",
    guide: [
      { q: "How much space does a 3-seater need?", a: "Most of ours are 78 in (198 cm) wide and 34 in deep. Leave about 36 in (90 cm) to walk in front, and 16 in between the sofa and a coffee table." },
      { q: "Which fabric is easiest with children?", a: "Leatherette wipes clean; chenille and linen-look hide marks well. Velvet is the softest but shows pressure marks." },
      { q: "Can you make a sofa in my size?", a: "Yes. Send the wall length and we quote a custom size; it is built in our Panki workshop in about 14 days." },
    ],
  },
  beds: {
    order: 2,
    title: "Beds",
    hindi: "पलंग",
    blurb: "Sheesham and mango wood beds: panel, storage, carved and four-poster.",
    intro: "Solid sheesham or mango wood, hand-rubbed PU polish and on-site fitting by our own fitters. Queen beds take a 78 × 60 in mattress, king beds 78 × 72 in.",
    guide: [
      { q: "Queen or king?", a: "A queen (66 in wide frame) suits rooms from 10 × 10 ft; a king (78 in) needs about 11 × 11 ft to keep 24 in free on both sides." },
      { q: "Hydraulic or box storage?", a: "Hydraulic lifts the whole base with gas struts, so you reach everything without moving the mattress. Box storage opens in sections and costs less." },
      { q: "Is the mattress included?", a: "No. Pick one from our mattresses; the planner and the product page suggest the right size." },
    ],
  },
  wardrobes: {
    order: 3,
    title: "Wardrobes",
    hindi: "अलमारी",
    blurb: "2, 3 and 4-door wardrobes, sliding wardrobes and sheesham almirahs.",
    intro: "Laminated BWP ply or solid sheesham with soft-close hinges, assembled and fixed to the wall by our fitters. Every almirah has a locker.",
    guide: [
      { q: "How much room do the doors need?", a: "Hinged doors need about 22 in (56 cm) in front to open fully; sliding wardrobes need none, which suits narrow rooms." },
      { q: "Will an 84 in wardrobe fit my ceiling?", a: "Most Indian ceilings are 120 in (10 ft) or more, so yes; tell us if you have a loft or a sloping roof." },
    ],
  },
  dining: {
    order: 4,
    title: "Dining sets",
    hindi: "डाइनिंग",
    blurb: "4, 6 and 8-seater sets in sheesham and mango wood, marble tops and benches.",
    intro: "Tables and chairs in sheesham or mango wood, with cushioned seats. Marble-top sets use 18 mm Indian marble.",
    guide: [
      { q: "What size table for my room?", a: "Keep 36 in (90 cm) between the table edge and the wall so chairs can pull out. A 6-seater (84 × 36 in) needs a room of about 13 × 9 ft." },
      { q: "Bench or chairs?", a: "A bench seats children more easily and tucks under the table; chairs are more comfortable for long meals." },
    ],
  },
  mattresses: {
    order: 5,
    title: "Mattresses",
    hindi: "गद्दा",
    blurb: "Memory foam, pocket spring, latex, coir and dual comfort; 6 and 8 inch.",
    intro: "Queen (78 × 60 in), king (78 × 72 in) and single sizes, all in stock at the godown and delivered with your bed.",
    guide: [
      { q: "Firm or soft?", a: "Back pain usually does better on medium-firm (memory foam, coir + foam). Side sleepers like the softer euro-top or latex." },
      { q: "6 or 8 inch?", a: "8 inch feels plusher and suits heavier sleepers; 6 inch suits beds with a high footboard and children." },
    ],
  },
  "office-chairs": {
    order: 6,
    title: "Office chairs",
    hindi: "कुर्सी",
    blurb: "Ergonomic mesh, executive, task, gaming and visitor chairs.",
    intro: "Class-3 gas lifts, synchro-tilt mechanisms and nylon bases, all in stock for delivery in two days.",
    guide: [{ q: "Which chair for long work-from-home days?", a: "An ergonomic mesh chair with lumbar support and adjustable arms; it stays cool in the Kanpur summer." }],
  },
  decor: {
    order: 7,
    title: "Decor & accents",
    hindi: "सजावट",
    blurb: "Cane and rattan, lamps, mirrors, coffee tables, rugs and quilts.",
    intro: "Smaller pieces that finish a room: cane and rattan, brass lamps, Jaipuri quilts, jute rugs and sheesham accents. All in stock.",
    guide: [{ q: "Are cane pieces OK in humid weather?", a: "Yes, indoors. Keep them out of direct rain and wipe with a dry cloth." }],
  },
  custom: {
    order: 8,
    title: "Made to order",
    hindi: "आपके नाप का",
    blurb: "Beds, wardrobes, kitchens, mandirs and more, built to your size.",
    intro: "Our Panki workshop builds to your drawing: beds, wardrobes, kitchens, TV units, pooja mandirs and panelling. Prices are for the reference size; we confirm the final price after measuring.",
    guide: [
      { q: "How does made to order work?", a: "Tell us the size and finish, pay the advance, and our carpenters build it in 15–25 days. You can see it at the workshop before polish." },
      { q: "Why is the price per foot?", a: "Wardrobes and kitchens are priced per running foot and panelling per square foot, so the price grows with your wall." },
    ],
  },
};

export const NAV = [
  { href: "/c/sofas", label: "Sofas" },
  { href: "/c/beds", label: "Beds" },
  { href: "/c/wardrobes", label: "Wardrobes" },
  { href: "/c/dining", label: "Dining" },
  { href: "/c/mattresses", label: "Mattresses" },
  { href: "/c/office-chairs", label: "Office" },
  { href: "/c/decor", label: "Decor" },
  { href: "/c/custom", label: "Made to order" },
];

export const whatsappLink = (text: string, phone: string = SITE.whatsapp) => `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
