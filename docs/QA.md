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
