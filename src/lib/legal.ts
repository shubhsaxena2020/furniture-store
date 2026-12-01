import { SITE, STORES } from "./site";

/**
 * Consumer-law pages (Consumer Protection (E-Commerce) Rules, 2020; DPDP Act, 2023). The business is
 * fictional: every name, number and ID marked DEMO is a placeholder for the owner to replace.
 */

export type LegalDoc = { slug: string; title: string; summary: string; sections: { h: string; p: string[] }[] };

const UPDATED = "1 December 2026";
const addr = STORES.map((s) => `${s.name}: ${s.address.join(", ")}`);

export const LEGAL: LegalDoc[] = [
  {
    slug: "seller",
    title: "Seller details",
    summary: "Who sells and makes the furniture on this website, and how to reach us.",
    sections: [
      { h: "Seller", p: [`Legal name: ${SITE.legalName}.`, `GSTIN: ${SITE.gstin} (placeholder for the demo).`, "Business type: inventory e-commerce entity. We sell only our own furniture, made in our own workshop or bought by us for resale; we are not a marketplace."] },
      { h: "Addresses", p: [...addr, "Registered and head office: the Mall Road showroom address above."] },
      { h: "Contact", p: [`Customer care: ${SITE.phone}, ${SITE.email}, every day 10:30–20:30.`, `Grievance officer: ${SITE.grievance.name}, ${SITE.grievance.email}, ${SITE.grievance.phone}.`, `Nodal officer (resident in India): ${SITE.nodal.name}, ${SITE.nodal.email}.`] },
      { h: "Products", p: [`Manufacturer: ${SITE.manufacturer}. Country of origin of all products: ${SITE.countryOfOrigin}.`, "Every price shown is the total price including GST. Delivery and installation are free in the areas we serve; there are no other charges at checkout."] },
      { h: "This is a demonstration", p: ["Darukala Furniture is a fictional business used to demonstrate this store. Payments run in test mode (SANDBOX), no money is taken and no order is delivered."] },
    ],
  },
  {
    slug: "grievance",
    title: "Grievance officer",
    summary: "How to complain, and how fast we must respond.",
    sections: [
      { h: "Grievance officer", p: [`${SITE.grievance.name}, ${SITE.grievance.designation}`, `${SITE.legalName}, ${STORES[0].address.join(", ")}`, `Email: ${SITE.grievance.email}. Phone: ${SITE.grievance.phone}. ${SITE.grievance.hours}.`] },
      { h: "Our commitment", p: ["We acknowledge every complaint within 48 hours of receiving it and resolve it within one month, as the Consumer Protection (E-Commerce) Rules, 2020 require.", "Write to us with your order number, what went wrong and photos if something is damaged. You get a complaint number in the acknowledgement."] },
      { h: "If you are not satisfied", p: ["You can approach the National Consumer Helpline (1915 or consumerhelpline.gov.in) or the District Consumer Disputes Redressal Commission, Kanpur Nagar."] },
    ],
  },
  {
    slug: "returns-refunds",
    title: "Returns and refunds",
    summary: "What you can return, how, and when the money comes back.",
    sections: [
      { h: "Damaged, defective or not as described", p: ["Check the piece when our fitters finish. Report any damage, defect or difference from the product page within 7 days of delivery by phone, WhatsApp or email, with photos.", "We inspect within 3 working days and then repair, replace or take it back for a full refund, at no cost to you. We never refuse to take back goods that are defective, deficient or not as described."] },
      { h: "Change of mind", p: ["Ready-to-ship pieces can be returned within 7 days of delivery if unused and undamaged; we collect them free in Kanpur and refund the full price.", "Made-to-order pieces are built to your size and choices, so they are not returnable for a change of mind. They can be returned if defective or different from the drawing you approved."] },
      { h: "Refunds", p: ["Refunds go to the original payment method within 5–7 working days of the pickup or the inspection (UPI and cards) or by bank transfer for pay-on-delivery orders.", "We do not deduct restocking or cancellation fees."] },
    ],
  },
  {
    slug: "shipping",
    title: "Delivery and installation",
    summary: "Where we deliver, how long it takes and what it costs.",
    sections: [
      { h: "Where", p: ["Kanpur city, Kanpur Dehat, Unnao, Lucknow, Kannauj, Etawah, Auraiya and Fatehpur. Enter your pincode on any product to check. For other places, leave your number and we will tell you the options."] },
      { h: "Cost", p: ["Delivery, unloading, assembly and installation are free in all the areas above. We take the packing away."] },
      { h: "When", p: ["Ready-to-ship pieces: about 5 days from the order (6–7 days outside Kanpur city).", "Made-to-order pieces: the making time on the product page (usually 14–20 days) plus 2 days.", "We call you the day before to fix a two-hour slot. We do not deliver on Sundays."] },
      { h: "On the day", p: ["Our crew needs a clear path; tell us about stairs without a lift or narrow doors at checkout. Wardrobes are fixed to the wall for safety."] },
    ],
  },
  {
    slug: "cancellation",
    title: "Cancellation",
    summary: "Cancel free of charge until the piece leaves the godown.",
    sections: [
      { h: "Before dispatch", p: ["Cancel from your order page or by calling us at any time before the invoice is issued for dispatch. There is no cancellation fee; any payment is refunded within 5–7 working days."] },
      { h: "Made-to-order pieces", p: ["You can cancel free of charge until cutting starts (stage 2 on your order page). After that, we refund the advance minus the cost of materials already cut, which we show you item by item. We do not charge cancellation fees beyond that cost."] },
      { h: "If we cancel", p: ["If we cannot deliver (for example, the last unit was damaged in the godown), we tell you at once and refund in full. We do not charge you for our cancellations."] },
    ],
  },
  {
    slug: "warranty",
    title: "Warranty",
    summary: "What is covered, for how long, and how to claim.",
    sections: [
      { h: "Cover", p: ["Beds and mattresses: 5 years. Sofas, wardrobes and dining sets: 3 years. Office chairs: 1 year. Decor and accents: 6 months. Made-to-order pieces: 1 year. The period runs from the delivery date shown on your order.", "The warranty covers manufacturing defects in the frame, joinery, hardware, mechanisms and foam."] },
      { h: "Not covered", p: ["Normal wear and fading, damage from water, termites in damp walls, direct sun or misuse, and changes made by someone other than our team."] },
      { h: "How to claim", p: ["Call or WhatsApp with your order number and photos. A technician visits within 3 working days in Kanpur; repairs under warranty are free."] },
    ],
  },
  {
    slug: "terms",
    title: "Terms of use and sale",
    summary: "The rules for using this website and buying from us.",
    sections: [
      { h: "Prices and orders", p: ["Prices are in Indian rupees and include GST. A price shown when you place the order is the price you pay. An order is confirmed when you see the order number; for online payment modes, we start work once the payment (or the advance) is received.", "We may decline an order only for a stated reason, such as an address outside our delivery area or an obvious pricing error; you are refunded in full."] },
      { h: "Payments", p: ["UPI (full or advance), pay on delivery for ready-to-ship orders up to ₹1,00,000, and card or EMI at the showroom. On this demo site online payments are simulated (SANDBOX) and no money is taken."] },
      { h: "Product information", p: ["Dimensions are in inches and centimetres and may vary by up to half an inch for handmade pieces. Wood grain and colour vary naturally; the drawings on this site show the design and size, not the exact grain."] },
      { h: "Reviews", p: ["We do not publish fake reviews or ratings, and we do not show reviews we have not received."] },
      { h: "Law", p: ["These terms are governed by Indian law; courts at Kanpur have jurisdiction, without limiting your rights under the Consumer Protection Act, 2019."] },
    ],
  },
  {
    slug: "privacy",
    title: "Privacy policy",
    summary: "What personal data we collect, why, and your rights under the DPDP Act, 2023.",
    sections: [
      { h: "What we collect", p: ["Name, mobile number, delivery address and pincode, optional email and GSTIN, and your order. If you send an enquiry, your name, number and message.", "We do not use advertising trackers. The site stores your cart, wishlist and compare list in your browser, and a signed cookie with your cart and (if you ask us to remember you) your details."] },
      { h: "Why", p: ["To deliver your order, issue the GST invoice, call you about delivery and service, and answer your enquiries. WhatsApp updates and the one reminder for an unfinished checkout are sent only if you tick the box for them."] },
      { h: "Who sees it", p: ["Our staff, our delivery and fitting crew, and our finance partner if you choose EMI. We do not sell your data."] },
      { h: "How long", p: ["Order and invoice records are kept for 8 years as tax law requires; enquiries for 2 years."] },
      { h: "Your rights", p: [`You can ask to see, correct or erase your data, withdraw consent, or nominate someone, by writing to ${SITE.grievance.email}. Complaints can go to the Data Protection Board of India.`] },
    ],
  },
];

export const LEGAL_UPDATED = UPDATED;
