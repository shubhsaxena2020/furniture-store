# Phase 1 — Finding: how the best furniture stores sell online

Research for **Darukala Furniture's public store** (fictional demo brand, Kanpur), the storefront of the furniture-ms back office.
Date: 1 Dec 2026. Method: web search and page reads of the retailers' own pages, help centres and terms, plus Google Search Central documentation and Indian legal commentary. Where a source was secondary (a partner or coupon site) it is marked *(secondary)*; claims I could not confirm on a primary page are marked **unverified** and were not used as hard requirements.

---

## 1. The ten reference stores at a glance

| Store | Market | What they do best (relevant to us) |
|---|---|---|
| **Pepperfry** | India marketplace + own brands (Mintwud, Woodsworth) | Huge PLP filter set (material, seating, finish, price, delivery time), "Assembly: Carpenter Assembly / No Assembly Required" field on every PDP, no-cost EMI messaging, studios across cities. |
| **Urban Ladder** | India, D2C | Clean PDPs with dimensions in cm per configuration, "Pre Assembled / Requires Assembly" field, warranty 12–36 months shown on the PDP, "Nearest store" module, a sofa configurator (`/configure-your-sofa`). Bank-specific EMI offers. |
| **IKEA India** | India, D2C | Pincode check for delivery eligibility, weight-based delivery charges, assembly via partners (Urban Company, Wify), click & collect from ₹79, very complete T&Cs per service, buy-back & resell. |
| **Wakefit** | India, D2C | 100-night trial on mattresses, "Free Next Day Delivery" by pincode on PDP, size chooser with inches and cm side by side (`72" x 48" | 1.83m x 1.22m`), long warranty (7–10 years) on PDP. |
| **Durian** | India, D2C + studios | Free shipping on online orders, delivery estimate by pincode and availability, customisation studios, 5-year warranty messaging. |
| **Nilkamal** | India, D2C | Pincode check on PDP for delivery timelines, free shipping on selected pincodes else ₹999, installation within 2–5 days after delivery or DIY, warranty and toll-free on the PDP. |
| **Godrej Interio** | India, D2C + dealers + Bajaj EMI network | Free installation on knock-down products, 1-year manufacturing warranty, heavy reliance on consumer-finance (Bajaj) EMI at partner stores *(secondary)*. |
| **West Elm** | US | Fabric, leather and wood **swatch** programme, "Furniture delivered in 1–4 weeks" as a shopping facet, room-led merchandising. |
| **Article** | US/Canada | Editorial photography, very clear dimension drawings, delivery estimate on PDP, "Will it fit" doorway guidance **(unverified this time; known pattern)**. |
| **Castlery** | US/SG/AU | Zip-code delivery details and fees on every PDP, **Web AR** "picture our designs in your home", Room Designer tool, free swatches, 30-day returns, "Fully Assembled" label. |

Sources: Pepperfry PDPs ([sheesham sofa](https://www.pepperfry.com/product/durbuy-sheesham-wood-311-seater-sofa-in-provincial-teak-finish-2227819.html), [sideboard](https://www.pepperfry.com/product/kalki-sheesham-wood-sideboard-in-provincial-teak-1913866.html), [no-cost EMI T&C](https://www.pepperfry.com/tnc-nocostemi.html)); Urban Ladder ([Adelaide sofa](https://www.urbanladder.com/products/adelaide-sofa-cobalt), [Verona sofa](https://www.urbanladder.com/product/verona-essential-3-seater-fabric-sofa-in-ochre-9511977), [sofa configurator](https://www.urbanladder.com/configure-your-sofa?src=cat_2)); IKEA India ([delivery eligibility](https://www.ikea.com/in/en/customer-service/knowledge/articles/fe2f3117-f73d-4d46-84e4-c7gc14g1c4fd.html), [delivery charges](https://www.ikea.com/in/en/customer-service/knowledge/articles/e0e73b5d-7ef0-45e2-b112-2g33993g1b80.html), [delivery T&C](https://www.ikea.com/in/en/customer-service/terms-conditions/ikea-india-delivery-service-terms-and-conditions-pubc7928a40), [services T&C](https://www.ikea.com/in/en/customer-service/terms-conditions/ikea-india-services-terms-and-conditions-pubdcc41d20), [returns](https://www.ikea.com/in/en/customer-service/returns-claims)); Wakefit ([dual comfort mattress](https://www.wakefit.co/mattress/dual-comfort-mattress/WDCM72485), [home](https://wakefit.co)); Durian ([shipping & delivery policy](https://www.durian.in/shipping-delivery-policy), [home](https://durian.in)); Nilkamal ([shipping & delivery](https://www.nilkamalfurniture.com/pages/shipping-delivery), [wardrobe PDP](https://www.nilkamalfurniture.com/products/nilkamal-joyce-2-door-wardrobe-classic-walnut-mjoyce2dr75wbcwn)); Godrej Interio via Bajaj Finserv *(secondary)* ([listing](https://www.bajajfinserv.in/godrej-furniture)); West Elm ([sale furniture](https://www.westelm.com/furniture/sale-furniture)); Castlery ([home/delivery](https://www.castlery.com/us), [room designer](https://www.castlery.com/us/room-designer), [Web AR](https://castlery.com/us/worth-coming-home-to)).

---

## 2. UX patterns worth copying (and how we will do them without copying anyone's look)

### 2.1 Category listing (PLP)
- **Filters that match how people choose furniture**: category/type, price band, material/wood, finish/colour, seating capacity or size (Queen/King, 2/3-seater, 2/3/4-door), *ready to ship vs made to order*, delivery time. Pepperfry and West Elm treat **delivery time** as a facet; for a shop with a workshop this is the single most useful filter ("in stock, ships in 2 days" vs "made in 14–20 days").
- **Sort**: popularity (bestseller tag), price low→high, high→low, newest, biggest discount.
- **Facet counts** next to each value; filters in the URL (shareable, crawlable canonical without them).
- **Card**: image, name, from-price (incl. GST), MRP struck through with % off, EMI "from ₹x/month", a badge for "Ready to ship" or "Made to order · 14 days", wishlist heart, compare checkbox. Hover shows a second view on desktop.
- **Mobile**: filters in a bottom sheet with "Show N results", sticky sort/filter bar.

### 2.2 Product page (PDP)
- **Gallery**: large zoomable images, thumbnails, swipe on mobile, a dimension drawing as one slide (Article, Urban Ladder). **3D/AR**: Castlery (Web AR) and IKEA (app) offer it; it needs real 3D models (GLB/USDZ) per product, which this shop does not have. Our substitute: an **interactive dimension drawing + "will it fit" checker** that is honest about being 2D.
- **Variant pickers**: size, finish, fabric as swatches; the price, availability and image update in place; each variant has a URL (`?v=SKU`) for SEO and sharing.
- **Price block**: selling price incl. GST, MRP and % off, "Inclusive of all taxes", EMI from-price with a link to the plan table, made-to-order advance.
- **Delivery by pincode**: enter pincode → "Delivered by Tue 9 Dec" or "Not serviceable yet"; Nilkamal/IKEA/Castlery/Durian all do this. Store the pincode for the session.
- **Assembly** field (Pepperfry, Urban Ladder): who assembles and how long.
- **Warranty, returns, country of origin** on the PDP (also legally required, see §4).
- **Specs table** and **dimensions** in inches and cm (Wakefit shows both).
- **Made-to-order customisation**: choose wood, finish, fabric; give a custom size → the price changes, so stores ask for a quote/consultation (Durian studios, Urban Ladder configurator). We will take *standard variants* straight to checkout and send *custom sizes* as a quote request (lead) to the back office.
- **Trust**: showroom address, "see it in the store", WhatsApp chat, real reviews only (we have none yet, so we show none).
- **Complementary + similar** products.

### 2.3 Inspiration
- **Room pages** (living, bedroom, dining, study, kids, pooja/utility) with a curated look and "shop the room" list (West Elm, Castlery, IKEA).
- **Style quiz** (Castlery/Article-style "find your style") ending in a curated list.
- **Room planner / size checker**: Castlery Room Designer; IKEA planners. Ours: give room size, style and budget → we pick pieces whose footprints fit with walking clearance.

### 2.4 Checkout
- Guest checkout by default, mobile number as the identity (India), address with pincode auto-check, delivery date estimate per item, a clear split of "ships now" vs "made to order".
- Cart shows GST-inclusive totals with a tax breakup; delivery and assembly charges shown before payment.

### 2.5 Post-purchase
- Order tracking page with stages (confirmed → in production → ready → out for delivery → delivered), WhatsApp updates, invoice download.

---

## 3. Indian checkout norms

| Norm | What we found | Decision for Darukala |
|---|---|---|
| **UPI** | The default payment for most Indian buyers; UPI deep links use the NPCI `upi://pay?pa=<vpa>&pn=<name>&am=<amount>&cu=INR&tn=<note>&tr=<ref>` format and a QR of the same string. | UPI **intent link** on phones + **QR** on desktop, amount pre-filled. Because there is no gateway account, payment is a clearly labelled **SANDBOX** simulation and the UPI ID is a placeholder. |
| **COD** | Common for furniture, often with a token advance, and refused above a limit. Nilkamal/IKEA collect on delivery for some orders. | **Pay on delivery** allowed for ready-to-ship orders up to ₹1,00,000; nothing is charged online, the balance is collected by the delivery crew (furniture-ms already records cash/UPI at the door). |
| **EMI** | Every Indian store shows "No-cost EMI" or "EMI from ₹x/month"; offers are bank-specific (Urban Ladder ICICI/HDFC; Pepperfry 24 months on baskets above ₹50,000 *(secondary, unverified)*). RBI (Sept 2013 circular) told banks that "zero per cent" EMI must not hide interest; a 2025 direction reportedly bars camouflaging interest as "no-cost" *(secondary)*. | Show **"EMI from ₹x/month"** computed at a stated interest rate (e.g. 14% p.a., 3–12 months) with an EMI table; never claim "no-cost". EMI is arranged at the showroom by the finance partner (furniture-ms has EMI cases); online it is informational. |
| **Advance on made-to-order** | Custom work is normally started after a 25–50% advance. | **"Pay advance"** option for orders that contain made-to-order lines: 30% advance (min ₹5,000) online, balance before dispatch. |
| **Pincode serviceability** | Every Indian store gates delivery by pincode (IKEA, Nilkamal, Wakefit, Durian). | Pincode table: Kanpur city and Kanpur Dehat (free delivery + installation), Lucknow/Unnao/nearby UP districts (paid, longer), rest of UP (paid, longer), elsewhere "not yet" (lead captured). |
| **Delivery & assembly** | Free delivery on selected pincodes else a fee (Nilkamal ₹999); assembly within 2–5 days or by the delivery crew. | Free delivery + installation in Kanpur; distance-banded fee elsewhere, shown on PDP and in cart. Delivery date = today + handling (2 days for stock, lead days for made to order) + transit by zone. |
| **GST** | B2C prices are shown inclusive of GST ("Inclusive of all taxes"); B2B buyers want a GST invoice with their GSTIN. | All prices incl. GST (the API is GST-inclusive in paise); the cart shows the GST included per rate; optional GSTIN at checkout (goes to the furniture-ms customer). |

---

## 4. Consumer law India requires on the site

**Consumer Protection (E-Commerce) Rules, 2020** (notified 23 July 2020 under the Consumer Protection Act, 2019). An **inventory e-commerce entity** (sells its own goods, like Darukala) must:
- display its **legal name**, **address of headquarters and all branches**, website name and address, **customer-care contact** and **grievance officer** name and contact;
- run a grievance mechanism: **acknowledge a complaint within 48 hours and redress it within one month** of receipt;
- appoint a **nodal officer** resident in India (for companies);
- display the **total price with its breakup**, **return, refund, exchange, warranty and guarantee**, **delivery and shipment**, **modes of payment**, and return-shipping cost;
- show **country of origin** of goods (commentary differs on whether inventory entities are exempt; we show it on every PDP anyway);
- **not post fake reviews**, not misrepresent features or quality, base advertising on actual characteristics;
- **not refuse to take back** defective or not-as-described goods; **no cancellation charges** unless the entity bears similar charges if it cancels;
- not **manipulate prices** for unreasonable profit; not discriminate between consumers of the same class.

Sources: [PRS India review](https://prsindia.org/billtrack/prs-products/rules-and-regulations-review-3851), [Khaitan & Co note (PDF)](https://khaitanco.com/sites/default/files/2020-08/Stricter%20Regulations%20on%20E-Commerce%20%E2%80%93%20The%20Consumer%20Protection%20(E-Commerce)%20Rules,%202020.pdf), [IndiaFilings summary](https://www.indiafilings.com/learn/consumer-protection-e-commerce-rules-2020), [LiveLaw analysis](https://www.livelaw.in/columns/consumer-protection-in-the-online-marketplace-an-analysis-of-consumer-protection-e-commerce-rules-2020-161516), [BananaIP on 2021 draft amendments](https://www.bananaip.com/intellepedia/consumer-protection-ecommerce-rules-2020-amendments-india/) (draft, not confirmed as final).

**Legal Metrology (Packaged Commodities) Rules** (e-commerce declarations, from general knowledge, not re-verified this session): manufacturer/packer name and address, country of origin, generic name, net quantity/dimensions, MRP (incl. of all taxes), consumer-care details must be shown on the listing. Our PDP has a "Legal declarations" block with all of them.

**Other policies a store needs**: privacy policy (Digital Personal Data Protection Act, 2023: notice, purpose, consent, grievance contact; we collect only what an order needs), terms of use, shipping policy, returns & refunds, cancellation, warranty, grievance officer page, seller details page.

**Pages we will ship**: `/legal/privacy`, `/legal/terms`, `/legal/returns-refunds`, `/legal/shipping`, `/legal/cancellation`, `/legal/warranty`, `/legal/grievance`, `/legal/seller`, and the declarations on every PDP. All carry "DEMO business, placeholder details" until the owner fills in the real legal name, GSTIN and officer.

---

## 5. SEO for a furniture store

From Google Search Central:
- **Product structured data** (snippets): `name` plus at least one of `offers`, `review`, `aggregateRating`; `Offer` needs `price`, `priceCurrency` (ISO 4217, required for merchant listings), `availability` (`InStock`, `OutOfStock`, `PreOrder`/`MadeToOrder`?); `priceValidUntil` recommended. Ratings must follow the review-snippet guidelines (we have no reviews, so we send none). [Product snippet docs](https://developers.google.com/search/docs/appearance/structured-data/product-snippet), [merchant listing docs](https://developers.google.com/search/docs/appearance/structured-data/merchant-listing).
- **Variants**: `ProductGroup` with `variesBy` (`https://schema.org/size`, `color`, `material`), `hasVariant` products each with a unique `sku`, `productGroupID`; on a single-page product the group `url` is the base page and each variant has its own URL with a query parameter that preselects it. [Product variants docs](https://developers.google.com/search/docs/appearance/structured-data/product-variants).
- **Shipping and returns**: `OfferShippingDetails` under `Offer` (destination country required, `deliveryTime` with `handlingTime`/`transitTime` recommended) or a site-wide `ShippingService` under `Organization`; `hasMerchantReturnPolicy` for returns. [Shipping policy docs](https://developers.google.com/search/docs/appearance/structured-data/shipping-policy?authuser=1), [2020 announcement](https://developers.google.com/search/blog/2020/09/new-schemaorg-support-for-retailer).
- **BreadcrumbList** on PLP/PDP, **Organization/FurnitureStore (LocalBusiness)** with both stores' addresses and hours, **FAQPage** on PDP/legal FAQ (rich result now limited to authoritative sites, but harmless and useful for AI search), **WebSite + SearchAction**.
- **Sitemaps**: one `sitemap.xml` (or index) with products, categories, rooms, legal pages; `lastmod` from the API's `updated_at`. `robots.txt` blocks cart, checkout, account, search result pages with parameters and API routes.
- **Canonical URLs**: one canonical per product (`/p/<slug>`), variant query `?v=` canonicalises to the base; PLP filters canonicalise to the unfiltered category; pagination with `?page=` self-canonical.
- **Core Web Vitals**: LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1 at the 75th percentile. Furniture sites fail on huge hero images and late-loading fonts: we use static/ISR HTML, `next/font` with `display: swap` and size-adjusted fallbacks, explicit width/height on every image, priority only on the LCP image, AVIF/WebP via `next/image`, no layout-shifting banners.
- **Image SEO**: descriptive file names/alt text ("Mughal Panel Bed in honey sheesham, queen"), `ImageObject` in product JSON-LD, image sitemap entries optional.
- **Content**: unique category intros (buying guides: "how to choose a sofa for a small Indian living room"), product descriptions from the back office, internal links between rooms, categories and products, Hindi/Hinglish synonyms in search (almirah, palang, diwan, takht).

---

## 6. What the back office (furniture-ms) gives us, and what it does not

Checked live against `https://furniture-ms-one.vercel.app/api/v1` with a key created on the Website API page (stored only in `.env.local` and Vercel):
- **150 published products** in 8 categories (sofas 24, beds 22, wardrobes 18, dining 18, mattresses 16, office chairs 16, decor 20, custom 16), **263 variants**; kinds: 52 stock, 82 both (stock or made to order), 16 made to order.
- Variant `options` keys: size, wood, finish, colour, fabric; `dims` in inches (`l`, `w`, `h`) on 189 variants, missing on decor, office chairs and mattresses (mattress size is in the variant name, e.g. "Queen 78×60").
- Prices: integer paise, GST-inclusive, MRP for every variant; GST 18% for all current categories; warranty months per product; lead days (14–20) for made to order.
- **No product images** in the back office yet (all `images: []`). The store needs original artwork (see PLAN).
- Orders: `POST /orders` with `external_ref` and `Idempotency-Key`; payment modes accepted by the API are `upi`, `card`, `bank` (COD = no payment at order time); `409 out_of_stock` with `details.items`; made-to-order lines open job cards; promised date = today + max lead + 2.
- Webhooks are signed (`X-Signature: sha256=<hex HMAC>`) and sent for `order.created`, API cancellations, `delivery.scheduled`, `delivery.completed`; staff status changes inside furniture-ms are not all emitted, so the store must also **poll** `GET /orders/{id}` on the tracking page.
- No endpoint lists a customer's orders, so "my orders" is kept by the store (signed cookie + local storage) and the tracking page fetches each order live.

---

## 7. Gaps in the market a small Kanpur shop can win on

1. **Workshop transparency**: the big stores sell finished goods; Darukala makes pieces. Showing "made in our Panki workshop in N days" with a live stage on the tracking page is a genuine differentiator.
2. **Honest pricing**: one GST-inclusive price, the GST shown, EMI with the interest shown, no fake "no-cost" claims, no fake reviews or fake urgency.
3. **Size-first shopping**: Indian rooms are small; a fit checker using real dimensions (inches *and* cm) beats a generic AR button.
4. **Local service**: free delivery + installation in Kanpur, a showroom on Mall Road, WhatsApp click-to-chat.
5. **Fast on cheap phones**: static pages, small images, no heavy 3D on load.
