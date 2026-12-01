import { expect, test, type Page } from "@playwright/test";
import { canOrder, cancel, fromUrl, getOrder } from "./fms";

/**
 * The whole purchase: browse → filter → product page → add to cart → checkout (sandbox payment) →
 * the order exists in furniture-ms with the right lines and payment → cancelled through the store,
 * which releases the stock in furniture-ms. Every order a test creates is cancelled.
 */

const phone = () => `90000${String(Date.now()).slice(-5)}`;
const created: { id: string; token: string }[] = [];

test.afterAll(async ({ request }) => {
  for (const o of created) console.log(`e2e cleanup ${o.id}: cancel → ${await cancel(request, o.id, o.token).catch((e) => String(e))}`);
});

async function fillCheckout(page: Page, pin: string) {
  await page.getByLabel("Full name").fill("E2E Test Buyer");
  await page.getByLabel("Mobile number").fill(phone());
  await page.getByLabel("Address (house, street, area)").fill("12 Test Lane, Swaroop Nagar");
  await page.getByLabel("City").fill(pin.startsWith("226") ? "Lucknow" : "Kanpur");
  await page.getByTestId("checkout-pincode").fill(pin);
  await expect(page.getByTestId("checkout-delivery")).toContainText("Delivery and installation by");
}

test("browse, filter, buy with sandbox UPI, see it in furniture-ms, cancel", async ({ page, request, isMobile }) => {
  test.skip(!canOrder(), "needs a store connected to furniture-ms");
  await page.goto("/");
  await expect(page.getByTestId("demo-banner")).toBeVisible();
  await page.goto("/c/office-chairs");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Office chairs");
  const count = page.getByTestId("result-count");
  const before = Number((await count.textContent())?.match(/\d+/)?.[0]);

  if (isMobile) await page.getByTestId("open-filters").click();
  await page.getByRole("checkbox", { name: /Ergonomic mesh chair/ }).first().check();
  if (isMobile) await page.getByTestId("apply-filters").click();
  await expect(page).toHaveURL(/type=chair-mesh/);
  await expect.poll(async () => Number((await count.textContent())?.match(/\d+/)?.[0])).toBeLessThan(before);

  await page.getByTestId("product-grid").getByRole("link", { name: /^Kaam Ergo Mesh Chair$/ }).first().click();
  await expect(page).toHaveURL(/\/p\/kaam-ergo-mesh-chair/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Kaam Ergo Mesh Chair");

  await page.getByTestId("opt-finish").filter({ hasText: "Grey" }).click();
  await expect(page).toHaveURL(/v=OC-001-02/);
  await page.getByTestId("pincode").fill("208001");
  await page.getByRole("button", { name: "Check", exact: true }).click();
  await expect(page.getByTestId("pincode-result")).toContainText("Delivered and installed by");
  await expect(page.getByTestId("availability")).toContainText("Ready to ship");
  await page.getByTestId("add-to-cart").click();
  await expect(page.getByTestId("cart-drawer")).toBeVisible();
  await expect(page.getByTestId("cart-drawer")).toContainText("Kaam Ergo Mesh Chair");
  await page.getByTestId("cart-drawer").getByRole("link", { name: "Checkout" }).click();

  await expect(page).toHaveURL(/\/checkout/);
  await expect(page.getByTestId("sandbox-note")).toBeVisible();
  await fillCheckout(page, "208001");
  await page.getByTestId("pay-upi").check();
  await page.getByTestId("place-order").click();

  await expect(page).toHaveURL(/\/order\/[0-9a-f-]{36}\?t=.+&pay=upi/, { timeout: 60_000 });
  const o0 = fromUrl(page.url());
  created.push(o0);
  console.log(`e2e order created ${o0.id}`);
  await expect(page.getByTestId("pay-panel")).toContainText("SANDBOX");
  await page.getByTestId("start-pay").click();
  await page.getByTestId("simulate-success").click({ timeout: 45_000 }); // the intent reads the order live from the back office
  await expect(page.getByTestId("pay-message")).toContainText("recorded");
  await expect(page.getByTestId("balance")).toHaveText("₹0");

  // the order is really in furniture-ms, paid, with the variant we chose
  const o = await getOrder(request, o0.id, o0.token);
  expect(o.external_ref).toMatch(/^DKW-\d{6}-[0-9A-F]{6}$/);
  expect(o.lines.map((l) => [l.sku, l.qty, l.kind])).toEqual([["OC-001-02", 1, "stock"]]);
  expect(o.totals.paid).toBe(o.totals.total);
  // furniture-ms moves a fully paid, all-from-stock order straight to "ready"
  expect(["confirmed", "ready"]).toContain(o.status);

  await page.goto("/track");
  await expect(page.getByTestId("my-orders")).toContainText(o.number);
  await expect(page.getByTestId("cart-link")).toHaveAccessibleName("Cart, 0 items");

  // cancel through the store
  await page.goto(`/order/${o0.id}?t=${o0.token}`);
  await page.getByTestId("cancel-order").click();
  await page.getByTestId("confirm-cancel").click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("This order was cancelled");
  expect((await getOrder(request, o0.id, o0.token)).status).toBe("cancelled");
});

test("made-to-order piece: advance payment, made-to-order line in the back office, then cleanup", async ({ page, request }) => {
  test.skip(!canOrder(), "needs a store connected to furniture-ms");
  await page.goto("/p/custom-study-table");
  await expect(page.getByTestId("availability")).toContainText("Made to order");
  await page.getByTestId("add-to-cart").click();
  await page.goto("/checkout");
  await fillCheckout(page, "226010");
  await expect(page.getByTestId("pay-cod")).toBeDisabled();
  await page.getByTestId("pay-advance").check();
  await page.getByTestId("place-order").click();
  await expect(page).toHaveURL(/pay=advance/, { timeout: 60_000 });
  const o0 = fromUrl(page.url());
  created.push(o0);
  console.log(`e2e order created ${o0.id}`);
  await page.getByTestId("start-pay").click();
  await expect(page.getByTestId("pay-panel")).toContainText("₹5,000");
  await page.getByTestId("simulate-success").click({ timeout: 45_000 }); // the intent reads the order live from the back office
  await expect(page.getByTestId("paid")).toHaveText("₹5,000");
  const o = await getOrder(request, o0.id, o0.token);
  expect(o.lines[0].kind).toBe("custom");
  expect(o.totals.paid).toBe(500000);
  expect(await cancel(request, o0.id, o0.token)).toBe(200);
});

test("pay on delivery; a quantity beyond stock is stopped before an order is created", async ({ page, request }) => {
  test.skip(!canOrder(), "needs a store connected to furniture-ms");
  await page.goto("/p/cotton-dohar-single");
  await page.getByTestId("add-to-cart").click();
  await page.goto("/cart");
  const plus = page.getByTestId("cart-lines").getByRole("button", { name: "One more" });
  for (let i = 0; i < 19; i++) await plus.click();
  await expect(page.getByTestId("line-qty")).toHaveText("20");
  await expect(page.getByTestId("cart-lines")).toContainText(/Only \d+ left/);
  await expect(page.getByTestId("go-checkout")).toHaveAttribute("aria-disabled", "true");
  const minus = page.getByTestId("cart-lines").getByRole("button", { name: "One fewer" });
  for (let i = 0; i < 19; i++) await minus.click();
  await expect(page.getByTestId("line-qty")).toHaveText("1");
  await page.getByTestId("go-checkout").click();
  await fillCheckout(page, "208002");
  await page.getByTestId("pay-cod").check();
  await page.getByTestId("place-order").click();
  await expect(page).toHaveURL(/\/order\/[0-9a-f-]{36}\?t=[^&]+$/, { timeout: 60_000 });
  const o0 = fromUrl(page.url());
  created.push(o0);
  console.log(`e2e order created ${o0.id}`);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Thank you");
  await expect(page.getByTestId("pay-panel")).toHaveCount(0);
  const o = await getOrder(request, o0.id, o0.token);
  expect(o.totals.paid).toBe(0);
  expect(await cancel(request, o0.id, o0.token)).toBe(200);
});
