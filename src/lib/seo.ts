import type { Product } from "./catalog-model";
import { addDays, todayIST } from "./delivery";
import { SITE, STORES } from "./site";

/** schema.org JSON-LD builders (Google: Product/ProductGroup, Offer, BreadcrumbList, FAQPage, Organization). */

export const abs = (path: string) => `${SITE.url}${path.startsWith("/") ? path : `/${path}`}`;
const rupees = (paise: number) => (paise / 100).toFixed(2);

export function organizationLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": abs("/#org"),
    name: SITE.name,
    url: SITE.url,
    logo: abs("/icon.svg"),
    email: SITE.email,
    telephone: SITE.phone,
    contactPoint: [{ "@type": "ContactPoint", contactType: "customer service", telephone: SITE.phone, email: SITE.email, areaServed: "IN", availableLanguage: ["en", "hi"] }],
    subOrganization: STORES.map((s) => storeLd(s.id)),
  };
}

export function storeLd(id: string) {
  const s = STORES.find((x) => x.id === id)!;
  return {
    "@type": "FurnitureStore",
    "@id": abs(`/stores#${s.id}`),
    name: `${SITE.name}, ${s.name}`,
    address: { "@type": "PostalAddress", streetAddress: s.address[0], addressLocality: "Kanpur", addressRegion: "Uttar Pradesh", postalCode: s.pincode, addressCountry: "IN" },
    geo: { "@type": "GeoCoordinates", latitude: s.lat, longitude: s.lng },
    telephone: s.phone,
    url: abs(`/stores#${s.id}`),
    openingHours: s.id === "panki" ? "Mo-Sa 09:30-18:30" : "Mo-Su 10:30-20:30",
  };
}

export function websiteLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE.name,
    url: SITE.url,
    potentialAction: { "@type": "SearchAction", target: { "@type": "EntryPoint", urlTemplate: `${abs("/search")}?q={search_term_string}` }, "query-input": "required name=search_term_string" },
  };
}

export function breadcrumbLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: abs(it.path) })),
  };
}

export function faqLd(qas: { q: string; a: string }[]) {
  return { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: qas.map((x) => ({ "@type": "Question", name: x.q, acceptedAnswer: { "@type": "Answer", text: x.a } })) };
}

const returnPolicy = {
  "@type": "MerchantReturnPolicy",
  applicableCountry: "IN",
  returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
  merchantReturnDays: 7,
  returnMethod: "https://schema.org/ReturnByMail",
  returnFees: "https://schema.org/FreeReturn",
};

function shipping(handlingMax: number) {
  return {
    "@type": "OfferShippingDetails",
    shippingRate: { "@type": "MonetaryAmount", value: "0", currency: "INR" },
    shippingDestination: { "@type": "DefinedRegion", addressCountry: "IN", addressRegion: "UP" },
    deliveryTime: {
      "@type": "ShippingDeliveryTime",
      handlingTime: { "@type": "QuantitativeValue", minValue: 2, maxValue: handlingMax, unitCode: "DAY" },
      transitTime: { "@type": "QuantitativeValue", minValue: 1, maxValue: 3, unitCode: "DAY" },
    },
  };
}

/** ProductGroup with one Product per variant; each variant URL preselects it (`?v=SKU`). */
export function productLd(p: Product, images: string[]) {
  const url = abs(`/p/${p.slug}`);
  const priceValidUntil = addDays(todayIST(), 30);
  const variesBy = [
    p.variants.some((v) => v.sizeLabel) && "https://schema.org/size",
    p.variants.some((v) => v.options.colour || v.options.fabric || v.options.finish) && "https://schema.org/color",
    p.variants.some((v) => v.options.wood) && "https://schema.org/material",
  ].filter(Boolean);
  const variants = p.variants.map((v) => ({
    "@type": "Product",
    sku: v.sku,
    name: `${p.name}${v.name && v.name !== "Standard" ? `, ${v.name}` : ""}`,
    url: `${url}?v=${encodeURIComponent(v.sku)}`,
    image: images,
    ...(v.sizeLabel ? { size: v.sizeLabel } : {}),
    ...(v.finishLabel ? { color: v.finishLabel } : {}),
    ...(v.options.wood ? { material: v.options.wood } : {}),
    ...(v.dims ? { width: { "@type": "QuantitativeValue", value: v.footprint?.w ?? v.dims.l, unitCode: "INH" }, height: { "@type": "QuantitativeValue", value: v.dims.h, unitCode: "INH" }, depth: { "@type": "QuantitativeValue", value: v.footprint?.d ?? v.dims.w, unitCode: "INH" } } : {}),
    offers: {
      "@type": "Offer",
      url: `${url}?v=${encodeURIComponent(v.sku)}`,
      price: rupees(v.price),
      priceCurrency: "INR",
      priceValidUntil,
      itemCondition: "https://schema.org/NewCondition",
      availability: v.status === "ready" ? "https://schema.org/InStock" : v.status === "made_to_order" ? "https://schema.org/MadeToOrder" : "https://schema.org/OutOfStock",
      seller: { "@id": abs("/#org") },
      shippingDetails: shipping(v.status === "ready" ? 5 : p.lead_days + 2),
      hasMerchantReturnPolicy: returnPolicy,
    },
  }));
  return {
    "@context": "https://schema.org",
    "@type": "ProductGroup",
    name: p.name,
    description: p.description,
    url,
    productGroupID: p.code,
    brand: { "@type": "Brand", name: SITE.name },
    category: p.category.name,
    image: images,
    countryOfOrigin: "IN",
    ...(variesBy.length ? { variesBy } : {}),
    hasVariant: variants,
  };
}
