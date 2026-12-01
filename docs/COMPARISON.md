# Phase 6 — Comparison with the researched stores, and gaps closed

Compared feature by feature with the ten stores in [research/RESEARCH.md](../research/RESEARCH.md): Pepperfry, Urban Ladder, IKEA India, Wakefit, Durian, Nilkamal, Godrej Interio, West Elm, Article and Castlery. "Them" summarises what the best of them do (sources in the research doc); "Darukala" is this store as deployed.

## UX

| Area | Them | Darukala | Verdict |
|---|---|---|---|
| Listing filters | Type, price, material, size, delivery time (Pepperfry, West Elm), facet counts | Type, price band, size, finish/fabric, wood, availability (ready / made to order), facet counts, instant, URL-shareable, mobile bottom sheet | On par; delivery time is expressed as ready-to-ship vs made-to-order |
| Product imagery | Studio photos, lifestyle shots, zoom; Castlery/IKEA AR | Original measured drawings in the chosen finish, a dimension drawing and a top view, hover lens, full screen; owner photos used automatically when uploaded | **Gap (partly closed):** no photography or AR. Closed what can be closed without assets: every product shows true size, top view and fit |
| Size and fit | Dimensions table (Urban Ladder, Wakefit in/cm); Castlery Room Designer | Dimensions in inches and cm, "will it fit" (door + wall), room planner that places real pieces with walkways, rooms drawn to scale | Ahead for a small shop: fit is computed, not just listed |
| Delivery date | Pincode check on PDP (Nilkamal, IKEA, Castlery, Durian) | Pincode check with a dated promise on PDP and checkout, the same rule furniture-ms uses | On par |
| EMI | "No-cost EMI from ₹x" (bank offers) | EMI table with the interest shown, indicative rate | Honest by design; no bank tie-up yet |
| Made to order | Durian studios, Urban Ladder sofa configurator | Standard variants straight to cart, custom size → quote request into the back office; workshop page; order tracking shows workshop stages | Configurator is a gap (prices need the workshop's BOM costing) |
| Inspiration | Room pages, shop-the-look (West Elm, IKEA) | 6 rooms drawn to scale with "add the whole room" | On par |
| Style help | Castlery/Article style quizzes | Style quiz with a transparent engine | On par |
| Reviews | Ratings and photo reviews | None (no genuine reviews exist; fake reviews are prohibited) | Gap by necessity; structured data deliberately has no ratings |
| Account | OTP login, order history | OTP-less identity on the device, guest checkout, orders on the device, private order links | Gap: no cross-device history (no customer-orders endpoint in furniture-ms) |
| Wishlist / compare | Wishlist everywhere; compare on Pepperfry | Wishlist and side-by-side compare (4) | On par |

## Checkout and trust

| Area | Them | Darukala |
|---|---|---|
| Payment modes | UPI, cards, net banking, EMI, COD (limits vary) | UPI (sandbox), pay on delivery up to ₹1,00,000, advance for made-to-order; cards/EMI at the showroom. **Real gateway is a gap** (needs the owner's KYC) |
| Price transparency | "Inclusive of all taxes", sometimes delivery/assembly added at checkout (Nilkamal ₹999 outside free pincodes, IKEA by weight) | GST amount shown on PDP and per rate in the cart; delivery and installation free in every served pincode; no extra lines at checkout |
| Stock honesty | "Only N left" on some | Live stock from the godown on PDP and cart; 409 out of stock handled before taking money |
| Legal pages | Full T&Cs, grievance officer, seller details (all Indian stores) | Seller details, grievance officer (48 h / 1 month), returns, shipping, cancellation, warranty, terms, privacy (DPDP) + per-product legal declarations (country of origin, manufacturer, MRP, HSN/GST) |
| Consent | Mixed; many pre-tick WhatsApp opt-ins | Unticked consent, reminders only with consent |
| Support | Chat widgets, call centres | WhatsApp click-to-chat everywhere, showroom phone, enquiry forms into the back office |

## SEO

| Item | Typical big store | Darukala |
|---|---|---|
| Rendering | Mostly SSR/ISR (Next/Nuxt) | Static + ISR for home, 8 categories, 150 products, rooms, legal |
| Product structured data | Product + Offer, often AggregateRating | ProductGroup with per-variant Product/Offer (INR, InStock/MadeToOrder/OutOfStock, shipping details, return policy), no ratings |
| Breadcrumbs / FAQ / Organization | Common | All present; two FurnitureStore locations with geo and hours |
| Sitemap / robots / canonicals | Yes | Yes; variant and filter URLs canonicalise to the base page |
| Images | Photo alt text | Drawings with descriptive labels; OG images generated per product and category |
| Content | Buying guides, blogs | Category buying guides; no blog yet (gap) |

## Performance

The big stores ship heavy hero photos, carousels and third-party scripts (chat, analytics, A/B testing). Darukala's pages are text + inline SVG with no third-party scripts, so the mobile numbers in [LIGHTHOUSE.md](LIGHTHOUSE.md) are a structural advantage, not tuning.

## Gaps closed in this phase

1. **Instant filters**: filters waited for a server round-trip before the checkbox ticked (found by E2E); now local state mirrored to the URL.
2. **Rapid quantity taps** were lost on the cart page; quantities now come from the local cart.
3. **Repeat enquiries** (second product, custom size, abandoned checkout) from the same number were rejected by furniture-ms; now merged into the open lead (furniture-ms change).
4. **Webhooks** could be dropped by serverless after the response; furniture-ms now sends them with `after()`, and the store refreshes order pages on them (verified live: `order.created` and `order.status_changed` delivered and verified).
5. **Fit check** treated modular sofas as one block and ignored removable legs.

## Gaps left open (honest list)

- No photography, 3D or AR: the drawings are original and informative but they are not photos. The owner can upload real photos in furniture-ms (Catalogue → product → photos) and the store uses them automatically.
- No real payment gateway (sandbox only) and no email provider: both need the owner's accounts.
- No reviews (none exist), no blog.
- No cross-device order history: furniture-ms has no "orders by customer" endpoint; orders are kept on the device and by private link.
- Delivery is limited to Kanpur, Lucknow and nearby districts because the furniture-ms order API has no delivery-charge line; adding one would allow paid delivery further away.
