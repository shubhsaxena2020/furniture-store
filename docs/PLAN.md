# Phase 2 — Plan: Darukala Furniture public store

The public, SEO-friendly, animated store for the fictional **Darukala Furniture**, Kanpur (Mall Road Showroom; Panki Workshop & Godown). It has **no database of its own**: the catalogue, stock, customers, orders, payments and enquiries live in the back office **furniture-ms** and are reached only server-side through its Website API v1 (`/api/v1`, OpenAPI 3.1). Research: [research/RESEARCH.md](../research/RESEARCH.md).

Stack (same family as furniture-ms / restaurant-ms / gym-ms / myra-clinic-ms): **Next.js 16 App Router, React 19, TypeScript, Tailwind CSS 4, Motion (Framer Motion) for animation, Zod, Vitest, Playwright, GitHub Actions, Vercel (region `bom1`, free tier)**.

---

## 1. Sitemap

| Path | Rendering | Purpose |
|---|---|---|
| `/` | static + ISR (10 min) | Home: interactive measured-drawing hero, categories, ready-to-ship rail, workshop process, rooms, planner + quiz entry, stores |
| `/c/[category]` | static per category + ISR | Listing with filters and sort (client-side over the category's products, URL-synced; canonical is the bare category URL) |
| `/p/[slug]` (`?v=SKU`) | static per product + ISR | Product page: art gallery, variants, price + GST + EMI, delivery by pincode, made-to-order options, specs, dimensions, fit check, legal declarations, similar + complementary |
| `/search?q=` | dynamic, `noindex` | Synonym-aware search with the parsed query explained |
| `/rooms`, `/rooms/[room]` | static | Room inspiration (living, bedroom, dining, study, kids, storage) with a drawn room scene and "shop this room" |
| `/planner` | static shell + client engine | "Find furniture for my room": room size + style + budget → sets that fit, with a top-down plan |
| `/style-quiz` | static shell + client engine | 6-question style quiz → style profile + picks |
| `/cart` | dynamic | Cart (server session cookie + local storage), stock re-check, totals with GST |
| `/checkout` | dynamic, `noindex` | Contact → delivery (pincode serviceability, date) → payment mode → review → place order |
| `/order/[id]?t=` | dynamic, `noindex` | Confirmation + live tracking (signed link), sandbox payment, WhatsApp/email templates |
| `/track` | dynamic, `noindex` | Orders saved on this device/account; open by link |
| `/account` | dynamic, `noindex` | OTP-less identity (name + mobile/email on this device), addresses, orders |
| `/wishlist`, `/compare` | client (local storage), `noindex` | Saved items; side-by-side compare (up to 4) |
| `/stores` | static | Store locator: both locations, hours, map link, what you can see where |
| `/contact` | static + form | Contact / enquiry form → `POST /leads` |
| `/ig` | static + form | Instagram link-in-bio landing with an enquiry form (`source: instagram`) |
| `/workshop` | static | How made-to-order works (the real job-card stages) |
| `/legal/{seller,privacy,terms,returns-refunds,shipping,cancellation,warranty,grievance}` | static | Consumer-law pages |
| `/sitemap.xml`, `/robots.txt`, OG images | generated | SEO |
| `/api/*` | route handlers | search, stock, pincode, cart sync, checkout, sandbox payment, webhook receiver, leads, abandoned-cart beacon, health |

## 2. Page specs (key behaviour)

**Home.** Hero = a measured drawing of a real catalogue bed being drawn in indigo line, its dimension lines ticking to the real inches/cm; a Queen/King toggle redraws it at the other size and updates the price from the API. Then: categories with Hindi names in Devanagari (सोफ़ा, पलंग, अलमारी…), "Ready to ship this week" (variants with stock), "Made in Panki" process strip (the real workshop stages: design → cutting → frame → joinery → sanding → polish → upholstery → QC), rooms, planner and quiz entry, the two stores, a short FAQ (with FAQPage JSON-LD).

**PLP.** Filter by type (derived from the product name: panel bed, storage bed, L-shape…), price band, size (Queen/King/2-, 3-seater/2-, 3-, 4-door), wood/finish/fabric/colour, availability (ready to ship / made to order), delivery time. Sort: popular (bestseller first), price ↑/↓, discount, newest (`updated_at`). Facet counts; chip row with clear-all; mobile bottom-sheet filters; URL state (`?type=&price=&size=…&sort=`) with `canonical` to `/c/<category>`. Cards: art, name, price incl. GST, MRP + % off, "EMI from ₹x/mo", ready/made-to-order badge with days, wishlist heart, compare toggle.

**PDP.** Gallery (studio view, front elevation with dimensions, top view; API photos first if the owner uploads any) with hover-zoom lens on desktop and swipe + full-screen on phones. Variant swatches (size, finish, fabric, colour) update art, price, availability and URL (`?v=SKU`, canonical to the base). Price block: price incl. GST, MRP struck, % off, GST included, EMI from-price + plan table. Availability: "Ready to ship · N in stock" or "Made to order in ~N days". Pincode box → serviceable? delivery date, free delivery + installation. Made-to-order options: choose a standard variant (direct to cart) or "Need a different size?" → custom-size quote request (lead with dimensions). Specs, dimensions in inches and cm, "Will it fit?" (doorway/room check with the real dims), warranty, returns summary, country of origin, legal declarations, FAQ, similar + complementary. Sticky add-to-cart bar on phones.

**Cart.** Lines with variant, qty (1–20), price, line total; live stock re-check on load (shortfall flagged before checkout); totals: items, discount vs MRP, GST included (per rate), delivery (free in served pincodes), total; "made to order" lines show lead time and the advance rule.

**Checkout.** One page, four steps (contact, delivery, payment, review). Pincode re-validated server-side; promised date estimate; GSTIN optional; explicit **unticked** consent checkboxes for WhatsApp updates/reminders (E-Commerce Rules 2020 forbid pre-ticked consent). Place order → server validates, creates the order in furniture-ms, then routes to payment or confirmation.

**Order page.** Status timeline mapped from furniture-ms (`confirmed → in_production → ready → partly_delivered/delivered`, `cancelled`), lines, totals with GST, paid/balance, invoice number when issued, deliveries (date, slot, status), sandbox payment panel while a balance is due and the mode is online, WhatsApp click-to-chat and email templates, cancel (before dispatch).

## 3. Design system ("the drafting table")

The site is a carpenter's drafting table: the chrome is cool and technical, the **furniture brings all the warmth** (honey/walnut sheesham, velvet, linen). The one bold element is the **measured drawing**: every product is drawn with real dimension lines, and the hero animates one.

| Token | Hex | Role |
|---|---|---|
| Vellum | `#E8EBE4` | page ground (cool drafting paper, not cream) |
| Sheet | `#F7F8F4` | raised surfaces, art panels |
| Graphite | `#23262B` | text, primary buttons |
| Indigo | `#22407A` | drawing lines, links, focus ring, selected states (indigo dye + blueprint) |
| Marigold | `#E0A228` | small highlights only: price drop %, "ready to ship" dot |
| Rule | `#C5CBC1` | hairlines, dimension leaders |

Wood/fabric colours for the art come from the variant (`Honey PU`, `Walnut`, `Frosty white`, `Velvet`, `Linen look`, `Leatherette`, `Chenille`, `Black`, `Grey`).

Type: **Bricolage Grotesque** (display; its condensed width at heavy weight is used as a visual element for headlines and prices) and **IBM Plex Sans** (UI and body; tabular figures for prices and dimensions) + **IBM Plex Sans Devanagari** for the Hindi category names. Scale 1.25 (14/16/20/25/31/39/49/61). Sentence case everywhere; no all-caps eyebrows, no "→" on buttons, no middle-dot meta strings. Left-aligned layouts on a 12-column grid, max text measure 68ch. Radii: 4px controls, 0 on art panels (drawings sit on the sheet like plates); no drop shadows except the cart drawer.

Accessibility: WCAG AA contrast (graphite on vellum 13:1, indigo on sheet 9:1), visible focus ring (indigo 2px offset), keyboard-operable swatches/filters/gallery, `aria-live` for cart and pincode results, form errors in text, `lang="hi"` on Devanagari spans, reduced motion respected.

## 4. Animation plan

- **One orchestrated moment**: the hero drawing (stroke-draw of the bed lines → dimension lines extend → wood fill fades in → numbers count). Size toggle morphs the geometry with a spring. ≤ 1.6 s, runs once.
- **Page transitions**: `template.tsx` cross-fade + 8px rise (200 ms) on route change.
- **Scroll-linked**: the workshop strip's progress line fills with scroll (`useScroll`); room scenes have a gentle parallax on the furniture layer. Nothing else animates on scroll.
- **Responses to actions**: add-to-cart button morphs to a tick and the cart count bumps; cart drawer slides in; wishlist heart pops; filter chips use layout animation; variant change cross-fades the art; gallery hover-zoom lens and full-screen viewer; pincode result slides open.
- `prefers-reduced-motion`: the hero shows the finished drawing, transitions become instant, parallax off (Motion `useReducedMotion` + CSS media query).
- Performance: Motion only in client islands; hero drawing is inline SVG (text + SVG are the LCP, no hero photo); animations use transform/opacity only.

## 5. AI features (no paid model needed)

Every result names the engine that produced it.
1. **Search** (`src/ai/search.ts`): normaliser (Hindi/Hinglish transliteration and synonyms: almirah/almari/alamari → wardrobe, palang/khat → bed, gadda → mattress, diwan/takht → bed, kursi → chair, mez → table, sofa cum bed → sofa-cum-bed, …), typo tolerance (Damerau-Levenshtein ≤ 1–2 against the catalogue vocabulary), BM25 over name/type/category/options/specs/description, and **query parsing** into filters ("king bed under 50k in walnut ready to ship" → size=King, price ≤ ₹50,000, finish=Walnut, ready). Results show "We read this as: …".
2. **Room planner** (`src/ai/planner.ts`): inputs room type, length × width (ft), style, budget. Needs per room (bedroom: bed + wardrobe [+ bedside, mattress]…), clearances (bed 24″ both sides + 30″ at foot; sofa 36″ walkway + 16″ to the coffee table; wardrobe door swing 22″; dining 36″ behind chairs), wall placement, floor-use cap 50%, budget search over candidate combinations ranked by style match and price use → up to 3 sets with a top-down SVG plan and reasons.
3. **Similar / complementary** (`src/ai/related.ts`): similar = weighted feature similarity (category, type, wood, finish/fabric, size, price ratio); complementary = rule graph (bed → mattress of the same size, bedside, wardrobe; sofa → coffee table, cushions, rug, TV unit; dining → crockery/console; office chair → study table/workstation) with a price-tier match.
4. **Style quiz** (`src/ai/style.ts`): 6 questions, answers add weights over 5 styles (Heritage carved, Classic, Modern minimal, Soft & cosy, Natural cane & jute); products get style vectors from name/type/material keywords; result = profile + top picks per category.
5. **Optional LLM**: only if `AI_BASE_URL`, `AI_API_KEY`, `AI_MODEL` are set (OpenAI-compatible), the search may ask the model to rewrite a query into the same filter JSON; on failure or timeout (2.5 s) the built-in parser answers. The results page says which one answered.

## 6. Data flow from furniture-ms

- `src/lib/fms.ts` (`server-only`): `fetch` with `Authorization: Bearer ${FMS_API_KEY}`; GETs cached (`next.revalidate` 300 s, tag `catalog`); POSTs carry an `Idempotency-Key`; typed errors (`out_of_stock` → `OutOfStockError` with items).
- **Catalogue snapshot**: `/products?limit=100` paginated by cursor (2 calls for 150 products) + `/categories`; every page derives from this snapshot (no per-product calls during the build → stays far below 120 req/min). Products are enriched in `src/lib/catalog.ts` (type, sizes, style vector, footprint from dims / mattress size in the name / typical footprint marked approximate).
- **Live stock**: `/stock?sku=` for the cart and checkout (no cache) and the PDP availability refresh (30 s).
- **Images**: if the API returns photos they are shown with `next/image` (remote pattern for the furniture-ms host); otherwise the store's own **original procedural drawings** (SVG, coloured by the variant) are used. The back office currently has no photos.
- **Revalidation**: ISR every 5 min + `revalidateTag('catalog')` and `order:<id>` from the webhook.

## 7. Cart, checkout and payment flow

1. **Cart** = lines `{sku, qty}` in local storage **and** an HMAC-signed `dk_cart` cookie (server session; same-origin, `httpOnly`, `sameSite=lax`); newest `updatedAt` wins on merge. Prices are never taken from the client: the server prices lines from the catalogue.
2. **Checkout session**: signed `dk_co` cookie holding the current `external_ref` (`DKW-YYMMDD-XXXXXX`) for this cart. **Idempotency-Key** = `dkw-<external_ref>-<sha256(body)[0:12]>`: a retry of the same request replays the stored response; a changed cart gets a new key while `external_ref` stays (no order was created); after an order is created the `external_ref` rotates. `409 out_of_stock` → the cart is annotated with what is left and the user can reduce or remove.
3. **Order**: `POST /customers` is implicit (customer object in the order), `POST /orders` with lines, delivery (address, pincode, preferred date) and notes (made-to-order choices, GSTIN, consent flags). The order id + a signed token form the private order link.
4. **Payment modes**: *UPI (pay full now)*; *Pay on delivery* (ready-to-ship orders ≤ ₹1,00,000, no made-to-order lines); *Pay advance* (orders with made-to-order lines: 30%, min ₹5,000, balance before dispatch). Card/net-banking/EMI: at the showroom (EMI shown as information).
5. **Gateway adapter** (`src/lib/payments/`): `PaymentGateway { id, mode: 'sandbox'|'live', createIntent(), confirm() }`. The only implementation is **`SandboxGateway`**: issues a signed intent (order, amount, expiry 15 min), renders a UPI QR/intent link built from a placeholder VPA, and a "Simulate success / failure" control. Success → `POST /orders/{id}/payments` (`mode: upi`, `reference: SBX-…`, Idempotency-Key per intent). Everything is labelled **SANDBOX — no real money moves**. No Razorpay/PayU account is created (they need sign-up/KYC).

## 8. "Fully automated"

- **Order status sync**: `POST /api/webhooks/fms` verifies `X-Signature: sha256=<HMAC>` with `FMS_WEBHOOK_SECRET` (constant-time), rejects stale/oversized bodies, then `revalidateTag('order:<id>')` / `catalog`. The order page also polls `GET /orders/{id}` (every 30 s while open) because not every status change inside furniture-ms emits a webhook.
- **Order messages**: email + WhatsApp templates (`src/lib/notify.ts`) for order placed, payment received, in production, ready, out for delivery, delivered; WhatsApp = click-to-chat links (`wa.me`) with the text prefilled; email is sent only if `RESEND_API_KEY` is configured, otherwise the template is shown with a "mailto" button (and the UI says email sending is off).
- **Abandoned cart**: when a shopper who gave a mobile number **and ticked the reminder consent** leaves checkout without ordering, a `sendBeacon` to `/api/abandoned` records a **lead** in furniture-ms (`source: website`, `interest: "Abandoned cart: …"`, `budget`, `external_ref: cart-<id>` so repeats are idempotent) for sales to follow up by WhatsApp.
- **Leads**: contact form, Instagram landing, custom-size quote requests, "notify me when back in stock", out-of-area pincodes → `POST /leads`.

## 9. SEO plan

- Server-rendered PLP/PDP from the API with ISR; `generateStaticParams` for all categories and products.
- JSON-LD: `ProductGroup` + `hasVariant` (`Product` with `sku`, `offers` {price in ₹, `priceCurrency: INR`, `availability` InStock / BackOrder (made to order) / OutOfStock, `priceValidUntil`, `shippingDetails` (IN, handling + transit days), `hasMerchantReturnPolicy`}), `BreadcrumbList`, `FAQPage` (PDP + home), `Organization` + two `FurnitureStore` locations, `WebSite` + `SearchAction`. No ratings (we have no genuine reviews).
- `sitemap.ts` (home, categories, products with `lastModified` = `updated_at`, rooms, planner, quiz, stores, contact, legal) and `robots.ts` (disallow cart, checkout, order, account, track, wishlist, compare, search, api).
- Metadata per page: title template "… | Darukala Furniture, Kanpur", description, canonical, Open Graph + Twitter, dynamic OG images (`opengraph-image.tsx`) for products and categories drawn from the same art.
- Breadcrumbs visible and in JSON-LD; descriptive alt text; Core Web Vitals budget: LCP < 2.5 s mobile, CLS < 0.1, JS per page < 150 kB gz where possible.

## 10. Environment

| Name | Where | Purpose |
|---|---|---|
| `FMS_API_BASE` | Vercel + `.env.local` | `https://furniture-ms-one.vercel.app/api/v1` |
| `FMS_API_KEY` | Vercel + `.env.local` + GitHub secret | the `fms_…` key (server-side only) |
| `FMS_WEBHOOK_SECRET` | Vercel (both projects) | shared HMAC secret for webhooks |
| `STORE_SECRET` | Vercel + `.env.local` | ≥ 32 chars, signs cookies, order links, payment intents |
| `NEXT_PUBLIC_SITE_URL` | Vercel | canonical origin |
| `AI_BASE_URL`, `AI_API_KEY`, `AI_MODEL` | optional | LLM query rewriting |
| `RESEND_API_KEY`, `MAIL_FROM` | optional | order emails |

## 11. Test plan

- **Unit (Vitest)**: money/GST display (inclusive → GST part per rate, rounding in paise, MRP % off), EMI maths, cart maths (merge, qty caps, totals, GST breakup, made-to-order advance, COD eligibility), checkout idempotency (key derivation, external_ref rotation, 409 handling with a fake API), webhook HMAC (valid, tampered, wrong secret, malformed header), signed cookies/tokens, delivery zones and dates, AI engines (synonyms, typos, query parsing, planner fit/clearance/budget, related, quiz), JSON-LD shape.
- **E2E (Playwright, desktop Chrome + Pixel 7)**: browse home → category → filter → PDP → choose variant → pincode → add to cart → checkout (sandbox UPI) → confirmation → the order is fetched from furniture-ms (`GET /orders/{id}` shows it with the right lines and the sandbox payment) → cancel through the store/API (stock released); plus search synonyms, planner, quiz, wishlist/compare, contact lead, legal pages, SEO tags (JSON-LD parse, canonical, sitemap, robots), reduced motion.
- **Lighthouse (mobile)** on home, a PLP and a PDP: targets ≥ 90 SEO / accessibility / best practices, ≥ 80 performance; recorded in `docs/LIGHTHOUSE.md`.
- **CI**: lint, typecheck, unit, build, E2E against `next start`; manual workflow "E2E against production" runs from GitHub's network.

## 12. Known constraints

- furniture-ms runs on an **interim free database that is deleted on 4 Dec 2026** unless the owner claims it or moves to Supabase (furniture-ms README, owner step 1). After a move the API key must be re-created and set again in Vercel.
- No real payment gateway, no email provider and no 3D/AR models: each is behind an adapter with a clearly labelled demo implementation.
