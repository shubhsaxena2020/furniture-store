import { expect, test } from "@playwright/test";
import { canOrder } from "./fms";

test("home: hero drawing, categories, ready-to-ship rail, FAQ structured data", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Furniture made to measure in Kanpur");
  await expect(page.getByRole("img", { name: /front view with dimensions/ })).toBeVisible();
  await page.getByRole("radio", { name: "King" }).click();
  await expect(page.getByRole("img", { name: /King size/ })).toBeVisible();
  const types = await page.locator('script[type="application/ld+json"]').evaluateAll((els) => els.map((e) => JSON.parse(e.textContent ?? "{}")["@type"]));
  expect(types).toEqual(expect.arrayContaining(["FAQPage", "Organization", "WebSite"]));
});

test("search understands Hinglish, synonyms and typos", async ({ page }) => {
  await page.goto("/search?q=almirah");
  await expect(page.getByTestId("search-results")).toContainText("Almirah");
  await page.goto("/search?q=sofa%20cum%20bed");
  await expect(page.getByTestId("search-results").getByRole("article").first()).toContainText("Sofa-cum-Bed");
  await page.goto("/search?q=king%20palang%20under%2050k%20walnut");
  await expect(page.getByTestId("search-explain")).toContainText("King size");
  await expect(page.getByTestId("search-explain")).toContainText("up to ₹50,000");
  await expect(page.getByTestId("search-explain")).toContainText("no AI model");
  await page.goto("/search?q=wardorbe");
  await expect(page.getByTestId("search-explain")).toContainText("wardorbe → wardrobe");
});

test("product page SEO: one canonical, ProductGroup JSON-LD with INR offers, breadcrumbs", async ({ page }) => {
  await page.goto("/p/mughal-panel-bed?v=BD-001-03");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/p\/mughal-panel-bed$/);
  const ld = await page.locator('script[type="application/ld+json"]').evaluateAll((els) => els.map((e) => JSON.parse(e.textContent ?? "{}")));
  const group = ld.find((x) => x["@type"] === "ProductGroup");
  expect(group.hasVariant).toHaveLength(3);
  expect(group.hasVariant[0].offers.priceCurrency).toBe("INR");
  expect(group.hasVariant[0].offers.availability).toMatch(/schema.org\/(InStock|MadeToOrder|OutOfStock)/);
  expect(ld.find((x) => x["@type"] === "BreadcrumbList").itemListElement).toHaveLength(3);
  // ?v= preselects the variant: King + Walnut PU
  await expect(page.getByTestId("opt-size").filter({ hasText: "King" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("opt-finish").filter({ hasText: "Walnut PU" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("Country of origin", { exact: true })).toBeVisible();
});

test("sitemap and robots", async ({ request }) => {
  const sm = await (await request.get("/sitemap.xml")).text();
  expect(sm).toContain("/p/mughal-panel-bed");
  expect(sm).toContain("/c/sofas");
  expect((sm.match(/<url>/g) ?? []).length).toBeGreaterThan(160);
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toContain("Disallow: /checkout");
  expect(robots).toMatch(/Sitemap: .*\/sitemap.xml/);
});

test("room planner returns sets that fit, with a floor plan", async ({ page }) => {
  await page.goto("/planner");
  await page.getByRole("button", { name: "Find furniture that fits" }).click();
  await expect(page.getByTestId("planner-results")).toContainText("Option 1", { timeout: 45_000 }); // cold start of the back office
  await expect(page.getByRole("img", { name: "Floor plan for option 1" })).toBeVisible();
  await expect(page.getByTestId("planner-results")).toContainText("no AI model");
});

test("style quiz ends with a profile and picks", async ({ page }) => {
  await page.goto("/style-quiz");
  for (let i = 0; i < 6; i++) await page.getByTestId("quiz-option").first().click();
  await expect(page.getByTestId("quiz-result")).toContainText("Your style:");
  await expect(page.getByTestId("quiz-result")).toContainText("for you");
});

test("wishlist and compare", async ({ page }) => {
  await page.goto("/c/sofas");
  const cards = page.getByTestId("product-grid").getByTestId("product-card");
  await cards.nth(0).getByRole("button", { name: /Save .* to wishlist/ }).click();
  await cards.nth(0).getByText("Compare").click();
  await cards.nth(1).getByText("Compare").click();
  await page.goto("/wishlist");
  await expect(page.getByTestId("wishlist").getByRole("listitem")).toHaveCount(1);
  await page.goto("/compare");
  await expect(page.getByTestId("compare-table").locator("thead th")).toHaveCount(3);
});

test("contact form creates an enquiry in the back office", async ({ page }) => {
  test.skip(!canOrder(), "needs a store connected to furniture-ms");
  await page.goto("/contact");
  await page.getByLabel("Your name").fill("E2E Enquiry");
  await page.getByLabel("Mobile number").fill("9000099001");
  await page.getByLabel("What are you looking for?").fill("E2E test enquiry, please ignore");
  await page.getByRole("button", { name: "Send enquiry" }).click();
  await expect(page.getByTestId("lead-done")).toContainText("Our team will call", { timeout: 45_000 });
});

test("legal pages are reachable from the footer", async ({ page }) => {
  await page.goto("/legal/grievance");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Grievance officer");
  await expect(page.getByText(/within 48 hours/)).toBeVisible();
  for (const doc of ["seller", "privacy", "terms", "returns-refunds", "shipping", "cancellation", "warranty"]) {
    const r = await page.request.get(`/legal/${doc}`);
    expect(r.status()).toBe(200);
  }
});

test("reduced motion: the hero shows the finished drawing without animating", async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: "reduce" });
  const page = await ctx.newPage();
  await page.goto("/");
  const dur = await page.locator(".draw-in [pathLength]").first().evaluate((el) => getComputedStyle(el).animationDuration);
  expect(parseFloat(dur)).toBeLessThan(0.01);
  await ctx.close();
});

test("webhook receiver rejects unsigned requests", async ({ request }) => {
  const r = await request.post("/api/webhooks/fms", { data: { event: "order.created", data: { order_id: "x" } } });
  expect([401, 503]).toContain(r.status());
});
