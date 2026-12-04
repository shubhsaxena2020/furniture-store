# Darukala Furniture: public store

The SEO-friendly, animated online store for **Darukala Furniture**, a **fictional** furniture business in Kanpur (Mall Road Showroom; Panki Workshop & Godown). It is the storefront of the back office **[furniture-ms](https://github.com/shubhsaxena2020/furniture-ms)** (roadmap project 4): the catalogue, live stock, customers, orders, payments and enquiries all live there and are reached **server-side only** through its Website API v1. The store has **no database of its own**.

- **Live:** https://furniture-store-seven-chi.vercel.app (Vercel, region `bom1`)
- **Repo:** https://github.com/shubhsaxena2020/furniture-store (private)
- Research: [research/RESEARCH.md](research/RESEARCH.md) · Plan: [docs/PLAN.md](docs/PLAN.md) · QA log: [docs/QA.md](docs/QA.md) · Comparison: [docs/COMPARISON.md](docs/COMPARISON.md) · Lighthouse: [docs/LIGHTHOUSE.md](docs/LIGHTHOUSE.md)
- Stack: Next.js 16 App Router, React 19, TypeScript, Tailwind CSS 4, Motion, Zod, Vitest, Playwright, GitHub Actions. Same family as furniture-ms, restaurant-ms, gym-ms and myra-clinic-ms.

> Demo store: payments run in a clearly labelled **SANDBOX** (no gateway account, no money moves); business details marked DEMO are placeholders.

## What's built

**Shop**
- Home with the one orchestrated animation: a real catalogue bed drawing itself (lines, dimensions, then wood), Queen/King toggle with the live API price.
- 8 category pages (static + ISR) with filters (type, price band, size, finish/fabric, wood, availability), facet counts, sort, URL-synced state, mobile filter sheet, buying guides with FAQ markup.
- 150 product pages (the 12 bestsellers are prerendered at build time; every other product renders on first visit and is then cached, ISR every 10 minutes): gallery (front drawing in the chosen finish, dimension drawing, top view; owner photos via `next/image` when furniture-ms has any) with hover lens and full-screen; variant swatches (`?v=SKU`); price incl. GST with the GST amount; MRP and % off; EMI plan table at a stated interest rate (never "no-cost"); live stock; pincode delivery date; made-to-order lead time and advance; custom-size quote; "will it fit" (door and wall); specs; dimensions in inches and cm; delivery/returns; legal declarations (seller, country of origin, MRP, HSN/GST, customer care); FAQ; "goes well with it" and similar products.
- Search with Hindi/Hinglish synonyms (almirah → wardrobe, palang → bed, gadda → mattress, sofa cum bed…), typo correction, price/size/finish/seats/doors parsing, live suggestions in the header.
- Room ideas (6 rooms drawn to scale with real pieces), room planner, style quiz, wishlist, compare (up to 4), store locator, contact, Instagram link-in-bio page, workshop page, 8 legal pages, OTP-less account (this device only) and order tracking.

**Original artwork**: furniture-ms has no product photos, so every product is drawn by a procedural SVG renderer (`src/art/`) from its type, real dimensions and the variant's wood, fabric or colour: front elevation, measured drawing and top view. Cards and room scenes load them as cached SVG files (`/art/p/<slug>/<sku>`, `/art/room/<room>`); the product gallery and the hero draw them inline. No brand's photos or look are used.

**AI catalogue without a paid model** (every result names its engine): BM25 search with synonyms and typo correction; room planner (wall placement with keep-clear zones, floor-use cap, budget search, floor plan drawing); similar products (feature similarity) and complementary products (pairing rules, a King bed gets King mattresses); style quiz (weighted answers × product style vectors). Optional: `AI_BASE_URL`/`AI_API_KEY`/`AI_MODEL` let a model rewrite search queries; ranking stays deterministic.

**Cart, checkout and payment**
- Cart in local storage **and** an HMAC-signed server-session cookie (newest wins); prices always recomputed on the server from the catalogue; live stock check; GST split per rate.
- Checkout: contact, address, pincode serviceability and delivery date, optional GSTIN, unticked WhatsApp consent, payment mode: **UPI (full)**, **pay on delivery** (ready-to-ship orders up to ₹1,00,000) or **advance** (30%, min ₹5,000, for made-to-order).
- Order creation: `POST /orders` with `external_ref` (`DKW-YYMMDD-XXXXXX`) and an Idempotency-Key derived from the exact body: retries return the same order, never a second one; `409 out_of_stock` updates the cart to what is left.
- Payment: a gateway adapter (`src/lib/payments/`) with one implementation, the **SANDBOX** gateway: signed 15-minute intent, NPCI UPI link and QR for a placeholder UPI ID, simulated bank answer, capture recorded with `POST /orders/{id}/payments` (`SBX-` reference).

**Automation**: signed webhook receiver (`/api/webhooks/fms`, HMAC on the raw body, replay window) that refreshes order pages and stock; the order page also polls furniture-ms every 30 s; WhatsApp click-to-chat and email templates for every order event (email sends only if `RESEND_API_KEY` is set); abandoned-checkout reminder records (only with consent) and every form (contact, Instagram, custom size, back in stock, out-of-area pincode, showroom visit) become leads in furniture-ms.

**SEO**: server-rendered pages with ISR; `ProductGroup`/`Product`/`Offer` (INR, availability incl. MadeToOrder, shipping details, return policy), `BreadcrumbList`, `FAQPage`, `Organization` + `FurnitureStore` ×2, `WebSite` + `SearchAction` JSON-LD; `sitemap.xml` (176 URLs, `lastModified` from the API) and `robots.txt`; canonical URLs (variants and filters canonicalise to the base page); Open Graph images generated from the drawings; descriptive alt text.

## Run locally

```bash
npm install
cp .env.example .env.local      # then fill FMS_API_KEY (create it in furniture-ms → Website API) and STORE_SECRET
npm run dev                     # http://localhost:3000
npm test                        # unit tests
npm run build && npx next start -p 3217
E2E_BASE_URL=http://localhost:3217 npm run test:e2e     # Playwright, desktop + Pixel 7
```

Without a key, `CATALOG_FIXTURE=1` builds from the committed catalogue snapshot (CI uses this, so CI needs no secret).

**Gentle builds.** A production build reads the catalogue once (2 calls of 100 products plus the categories, shared through the fetch cache) and prerenders about 57 pages with 3 workers, so it does not load the back office. `node scripts/count-build-requests.mjs` builds against a local mock of the Website API and prints how many requests the build sent (`--delay 1500` simulates a slow back office, `--fail` one that is down, `--max N` makes it a check). If the back office cannot be reached, `generateStaticParams` returns no pages and once a read has failed (after its one retry) the other reads in that build worker fail at once instead of repeating the call.

## Tests

- `npm test`: 74 Vitest unit tests for the furniture-ms client (retries, no POST retry),  money/GST/EMI, cart maths, idempotent checkout against a fake furniture-ms (retries, parallel double-clicks, 409 out of stock), webhook HMAC, sealed cookies/tokens, the sandbox gateway, catalogue enrichment, delivery zones and dates, and all four AI engines on the real catalogue snapshot.
- `npm run test:e2e`: 14 Playwright tests × 2 projects (desktop Chrome and Pixel 7): browse → filter → PDP → variant → pincode → add to cart → checkout → sandbox UPI → the order verified in furniture-ms → cancelled; made-to-order advance; pay on delivery; stock limits; search, planner, quiz, wishlist/compare, SEO tags, sitemap/robots, legal pages, reduced motion, webhook rejection. Every test order is cancelled.
- CI (`.github/workflows/ci.yml`): lint, typecheck, unit, build, E2E on `next start` (order tests skip without a back office). `e2e-production.yml` runs the full suite, including real sandbox orders, against the live site from GitHub's network.

## Environment variables

| Name | Needed | Purpose |
|---|---|---|
| `FMS_API_BASE` | yes | `https://furniture-ms-one.vercel.app/api/v1` |
| `FMS_API_KEY` | yes | furniture-ms Website API key (server-side only; Vercel env + `.env.local`) |
| `STORE_SECRET` | yes | ≥ 32 chars; signs cookies, order links, payment intents |
| `FMS_WEBHOOK_SECRET` | for webhooks | same value as furniture-ms `WEBHOOK_SECRET` |
| `NEXT_PUBLIC_SITE_URL` | yes | canonical origin for metadata, sitemap and JSON-LD |
| `AI_BASE_URL`, `AI_API_KEY`, `AI_MODEL` | optional | model-assisted search rewriting |
| `RESEND_API_KEY`, `MAIL_FROM` | optional | order emails |

## What the owner must do

See the final section of [docs/QA.md](docs/QA.md#what-the-owner-must-do).
