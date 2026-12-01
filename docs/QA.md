# Phase 5 — Bug hunt and QA log

Every bug found while building, testing and hunting on desktop (1440 × 900 Chrome) and phone (Pixel 7 emulation), with its fix. "Found by" says how: visual review of screenshots, unit test, E2E, lint/CI, Lighthouse, or manual exploration.

| # | Area | Bug | Found by | Fix |
|---|---|---|---|---|
| 1 | Art | Wood-grain strokes escaped above headboards and wardrobe doors (the curve's control point added the panel's absolute height) | Contact sheet of all 150 drawings | Grain bulge is relative to the panel only |
| 2 | Catalogue | "Bedside Table (pair)" was classified as a side table (regex `side table` matched first), so it drew a rattan stool and paired wrongly | Contact sheet | Bedside rule ordered before side table; unit test |
| 3 | Art | Height labels on the dimension drawings were clipped at the right edge | Contact sheet | Wider right margin on measured views |
| 4 | Art | Kids bed drew a stray dashed rectangle over the pillows | Contact sheet | Removed |
| 5 | AI | A King bed's "goes well with it" missed bedside tables: the size filter (King mattress) also rejected non-sized items | Unit test | Size pairing applies only to beds and mattresses |
| 6 | Money | EMI from-price showed paise ("₹3,052.68/month") | Desktop screenshot | Plans rounded up to whole rupees (never under-collect); test updated |
| 7 | Listing | Every card carried a "13% off" badge (all MRPs are ~15% above price), which was noise | Desktop screenshot | Badge removed; % off shown quietly next to the struck MRP |
| 8 | Listing | The "Compare" pill covered the drawing on every card | Desktop screenshot | Shown on hover/focus on desktop (always on touch), pinned to the card corner |
| 9 | Home | Hero drawing was rendered at 38% opacity (the measured view fades the furniture) | Desktop screenshot | `solid` option keeps the hero in full colour |
| 10 | Home | "Ready to ship" rail was all beds | Desktop screenshot | Round-robin by category |
| 11 | Cart | "Add the whole room" and planner "Add all" added only the last piece (stale closure over the cart) | Code review while testing | `addMany` folds all SKUs into one update |
| 12 | PDP | Fit check said an L-shape sofa will not pass a door; sofas sent with legs off and modular L-shapes were flagged "tight" | Desktop screenshot | Modular sofas count as assembled on site; sofas checked with legs removed (−4 in); default door 33 in |
| 13 | PDP | Dimension table labelled the only size row with a fabric name ("Leatherette") | Desktop screenshot | "All options" when every variant has the same size |
| 14 | Config | `vercel link` added `.env*` to `.gitignore`, which also ignored `.env.example` | git status | `!.env.example` re-included |
| 15 | Lint | React-compiler lint: hook-named helper `useFixture`, variable reassigned inside render (`RoomScene`), function used before declaration (`store-provider`), memoization not preservable (`Gallery`), comma expression, raw `<a>` to an internal page, unescaped apostrophe | CI (local lint run had silently not reported) | All fixed; CI lint green |
| 16 | CI | CI needed the furniture-ms key to build (the catalogue is fetched at build time), but secrets should not be copied to GitHub | CI design | `CATALOG_FIXTURE=1` builds from the committed catalogue snapshot; order tests run against production through the store's own endpoints |
| 17 | E2E | Variant-preselect assertion matched a gallery thumbnail button with the same name | CI E2E | Assert on the size/finish swatches by test id |
| 18 | furniture-ms | A second enquiry from a number with an open lead was rejected with 422, so abandoned-checkout reminders, custom-size quotes and back-in-stock requests were lost | Reading the API code while wiring leads | furniture-ms: repeat enquiries become a note on the open lead (`200`, `existing: true`) with follow-up today; unit test |
| 19 | furniture-ms | Webhooks were sent as a dangling promise after the response; Vercel can freeze the function before they go out | Code review | furniture-ms: URL read in-request, HTTP sent with `next/server` `after()`; `delivery.completed` now carries `order_id` |
| 20 | Listing | Filter checkboxes only ticked after a server round-trip (state lived in the URL via router navigation), so taps felt dead on slow networks | E2E (`check()` saw no state change) | Local state, mirrored to the URL with `history.replaceState` |
| 21 | Cart | Rapid "+" taps lost increments (each tap read the quantity from the last server-priced cart) | E2E (expected 20, got 16 and 2) | Quantities read from the local cart; prices from the server |
| 22 | E2E | Paid, all-from-stock orders are `ready` in furniture-ms, not `confirmed` | Production E2E | Assertion accepts both |
| 23 | E2E | Planner and contact form occasionally exceeded 20 s on the first call (cold start of the back office in Singapore) | Production E2E (passed on retry) | Longer timeout for those two; noted as a hosting limit |
| 24 | Performance | Every page started at opacity 0 until JavaScript ran (route-transition wrapper), so LCP waited for hydration: home LCP 4.2 s | Lighthouse mobile | First load never animates; only client navigations do. LCP 1.0–1.4 s |
| 25 | Performance | Product cards and room scenes were inline SVG: thousands of DOM nodes, ~2 s style/layout on mobile | Lighthouse mobile | Drawings served as cached SVG files (`/art/p/...`, `/art/room/...`) through `<img>`; DOM 676–957 nodes |
| 26 | Performance | The animation library loaded on every page (header, page transition, card buttons, listing, scroll line) | Lighthouse bootup time | CSS animations and CSS scroll-driven timelines; the cart drawer loads on first use |
| 27 | Performance | Category pages client-rendered all 24 cards after load (`useSearchParams` bailed out of server rendering) | Lighthouse long tasks (1.1 s) | The listing renders on the server and hydrates; a shared filter URL is applied after hydration |
| 28 | Accessibility | Footer phone/email links too close together for touch; listing cards' `h3` without an `h2`; sort select had no name on phones | Lighthouse | Larger tap targets, hidden "Products" heading, `aria-label` on the select. Accessibility 100 on all three pages |
| 29 | Phone | Mobile menu was clipped to the header's 64 px (the sticky header's `backdrop-filter` becomes the containing block for its fixed overlay) | Phone walkthrough screenshots | Menu rendered in a portal on `<body>` |
| 30 | Planner | Floor plan drew both bedside tables as one bar across the bed head | Phone walkthrough screenshots | Two separate tables, one each side |
| 32 | Resilience | Right after a deploy (cold data cache) furniture-ms did not answer the catalogue request within 15 s: `/search` returned 500, checkout failed without a clear message, and a failed price check made the cart look empty | Final production E2E from GitHub (desktop) + Vercel logs | Idempotent GETs retry once with a 20 s timeout; cart and checkout APIs return a clear 503; search shows "Search is catching up"; a failed price check keeps the last cart; 4 unit tests for the client |
| 31 | Automation | Verified, not a bug: abandoned checkout with consent → lead "Abandoned cart ₹3,299: 1 × Brass Table Lamp" in furniture-ms; webhooks `order.created` and `order.status_changed` delivered, signature verified, order page refreshed | Manual checks against production | — |

## Open issues

- **furniture-ms runs on an interim free database that is deleted on 4 Dec 2026** unless it is claimed or moved to Supabase (furniture-ms README, owner step 1). If it is recreated, the store's API key and the webhook URL setting are lost with it.
- Lighthouse on this shared, throttled laptop varies by ±10 points between runs (other jobs run at the same time and the runs use 4 cores at below-normal priority); see [LIGHTHOUSE.md](LIGHTHOUSE.md).
- First requests after idle can take 10–20 s: furniture-ms cold-starts and its interim database is in Singapore. Moving it to Supabase Mumbai (owner step 1) fixes most of this.
- No real payment gateway, email provider, photos, reviews or cross-device order history (see [COMPARISON.md](COMPARISON.md#gaps-left-open-honest-list)).

## What the owner must do

1. **Before 3 Dec 2026, midnight**: keep furniture-ms's data alive (claim the interim database or move to Supabase; see the furniture-ms README). After a move to a new database:
   - log in to furniture-ms as the owner → **Website API** → create a key with all scopes;
   - in Vercel → project **furniture-store** → Settings → Environment Variables, replace `FMS_API_KEY` (Production and Preview), then redeploy;
   - in furniture-ms → **Settings → Website API**, set the webhook URL to `https://furniture-store-seven-chi.vercel.app/api/webhooks/fms` (the shared `WEBHOOK_SECRET` is already set on both projects).
2. **Real business details**: replace every DEMO value in `src/lib/site.ts` (legal name, GSTIN, phones, emails, UPI ID, grievance and nodal officers, addresses) and in `src/lib/legal.ts`; remove the demo banner in `src/app/layout.tsx`.
3. **Payments**: open a gateway account (Razorpay/PayU/Cashfree need KYC), implement its `PaymentGateway` in `src/lib/payments/` next to the sandbox one, add its keys in Vercel, and switch `gateway` in `sandbox.ts` to it. Until then nothing can take real money (by design).
4. **Emails (optional)**: a Resend account → set `RESEND_API_KEY` and `MAIL_FROM` in Vercel.
5. **Photos (optional)**: upload real photos per product in furniture-ms (Catalogue → product → photos); the store shows them automatically through `next/image`, before the drawings.
6. **Domain (optional)**: add a custom domain in Vercel and set `NEXT_PUBLIC_SITE_URL` to it.
7. **Run the production E2E** any time from GitHub → Actions → "E2E against production" → Run workflow (it places sandbox orders and cancels them).
