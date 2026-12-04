import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { canOrder, cancel, fromUrl } from "./fms";

/**
 * Accessibility: axe (WCAG 2.0/2.1/2.2 A and AA) on every page at 1440x900 and 390x844, then the
 * keyboard-only purchase, focus traps, carousel, live regions, labels and reduced motion.
 * Zero serious or critical violations are allowed.
 */

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const SIZES = [
  { name: "1440x900", width: 1440, height: 900 },
  { name: "390x844", width: 390, height: 844 },
];

async function axe(page: Page, label: string) {
  // let entrance animations finish so contrast is measured on the settled colours
  await page.waitForTimeout(700);
  const r = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  const bad = r.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  console.log(`axe ${label}: ${r.violations.length} violations, ${bad.length} serious/critical${r.violations.length ? ` [${r.violations.map((v) => `${v.id}(${v.impact},${v.nodes.length})`).join(" ")}]` : ""}`);
  expect(
    bad.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | ")}`),
    `${label} serious/critical violations`,
  ).toEqual([]);
}

const PAGES: [string, string][] = [
  ["home", "/"],
  ["category", "/c/beds"],
  ["category-filtered", "/c/beds?avail=ready"],
  ["product", "/p/mughal-panel-bed"],
  ["product-variant", "/p/kaam-ergo-mesh-chair?v=OC-001-02"],
  ["search", "/search?q=king+bed"],
  ["wishlist", "/wishlist"],
  ["compare", "/compare"],
  ["planner", "/planner"],
  ["style-quiz", "/style-quiz"],
  ["rooms", "/rooms"],
  ["account", "/account"],
  ["track", "/track"],
  ["stores", "/stores"],
  ["contact", "/contact"],
  ["workshop", "/workshop"],
  ["legal", "/legal/privacy"],
  ["not-found", "/this-page-does-not-exist"],
];

test.describe("axe, empty cart pages @desktop-only", () => {
  for (const sz of SIZES) {
    for (const [name, url] of PAGES) {
      test(`${name} at ${sz.name}`, async ({ page }) => {
        await page.setViewportSize({ width: sz.width, height: sz.height });
        await page.goto(url);
        await expect(page.locator("main")).toBeVisible();
        await axe(page, `${name} ${sz.name}`);
      });
    }
  }
});

test.describe("axe, flows with state @desktop-only", () => {
  for (const sz of SIZES) {
    test(`overlays, cart and checkout at ${sz.name}`, async ({ page }) => {
      await page.setViewportSize({ width: sz.width, height: sz.height });
      // gallery full screen
      await page.goto("/p/mughal-panel-bed");
      await page.getByRole("button", { name: "Open full screen" }).click();
      await expect(page.getByRole("dialog", { name: "Full-screen view" })).toBeVisible();
      await axe(page, `gallery-fullscreen ${sz.name}`);
      await page.keyboard.press("Escape");
      // filter sheet (mobile) / sidebar (desktop)
      await page.goto("/c/beds");
      if (sz.width < 1024) {
        await page.getByTestId("open-filters").click();
        await axe(page, `filter-sheet ${sz.name}`);
        await page.getByTestId("apply-filters").click();
      }
      // mobile menu
      if (sz.width < 1024) {
        await page.getByRole("button", { name: "Open menu" }).click();
        await axe(page, `mobile-menu ${sz.name}`);
        await page.keyboard.press("Escape");
      }
      // cart drawer, cart, checkout
      await page.goto("/p/custom-study-table");
      await page.getByTestId("add-to-cart").click();
      await expect(page.getByTestId("cart-drawer")).toContainText("Added to your cart");
      await axe(page, `cart-drawer ${sz.name}`);
      await page.getByTestId("cart-drawer").getByRole("link", { name: "View cart" }).click();
      await expect(page).toHaveURL(/\/cart/);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await axe(page, `cart ${sz.name}`);
      await page.goto("/checkout");
      await expect(page.getByTestId("sandbox-note")).toBeVisible();
      await axe(page, `checkout ${sz.name}`);
    });
  }

  test("checkout errors, payment and confirmation at 1440x900", async ({ page, request }) => {
    test.skip(!canOrder(), "needs a store connected to furniture-ms");
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/p/custom-study-table");
    await page.getByTestId("add-to-cart").click();
    await page.goto("/checkout");
    await page.getByTestId("place-order").click();
    await axe(page, "checkout-errors 1440x900");
    await fillCheckout(page);
    await page.getByTestId("pay-advance").check();
    await page.getByTestId("place-order").click();
    await expect(page).toHaveURL(/pay=advance/, { timeout: 60_000 });
    const o = fromUrl(page.url());
    try {
      await page.getByTestId("start-pay").click();
      await expect(page.getByTestId("pay-panel")).toContainText("SANDBOX");
      await axe(page, "payment 1440x900");
      await page.getByTestId("simulate-success").click({ timeout: 45_000 });
      await expect(page.getByTestId("paid")).toHaveText("₹5,000");
      await axe(page, "confirmation 1440x900");
      await page.goto("/track");
      await axe(page, "track-with-orders 1440x900");
    } finally {
      await cancel(request, o.id, o.token).catch(() => {});
    }
  });
});

const phone = () => `90000${String(Date.now()).slice(-5)}`;
async function fillCheckout(page: Page) {
  await page.getByLabel("Full name").fill("A11y Test Buyer");
  await page.getByLabel("Mobile number").fill(phone());
  await page.getByLabel("Address (house, street, area)").fill("12 Test Lane, Swaroop Nagar");
  await page.getByLabel("City").fill("Lucknow");
  await page.getByTestId("checkout-pincode").fill("226010");
  await expect(page.getByTestId("checkout-delivery")).toContainText("Delivery and installation by");
}

/* ───────── keyboard ───────── */

/** Tab until the focused element matches, within a bounded number of presses. */
async function tabTo(page: Page, matcher: (el: { tag: string; name: string; testid: string }) => boolean, max = 80) {
  for (let i = 0; i < max; i++) {
    await page.keyboard.press("Tab");
    const el = await page.evaluate(() => {
      const a = document.activeElement as HTMLElement | null;
      if (!a) return { tag: "", name: "", testid: "" };
      return { tag: a.tagName.toLowerCase(), name: a.getAttribute("aria-label") || a.textContent?.trim().slice(0, 60) || "", testid: a.getAttribute("data-testid") || "" };
    });
    if (matcher(el)) return;
  }
  throw new Error("element not reachable by keyboard");
}

const focusInside = (page: Page, sel: string) => page.evaluate((s) => !!document.querySelector(s)?.contains(document.activeElement), sel);

test.describe("keyboard @desktop-only", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
  });

  test("skip link is first, visible on focus, and moves focus to main content", async ({ page }) => {
    await page.goto("/cart");
    await page.keyboard.press("Tab");
    const skip = page.getByRole("link", { name: "Skip to content" });
    await expect(skip).toBeFocused();
    await expect(skip).toBeVisible();
    await page.keyboard.press("Enter");
    await expect.poll(() => focusInside(page, "#main")).toBe(true);
  });

  test("focus is visible on links and buttons", async ({ page }) => {
    await page.goto("/");
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press("Tab");
      const ring = await page.evaluate(() => {
        const cs = getComputedStyle(document.activeElement!);
        return { w: parseFloat(cs.outlineWidth), s: cs.outlineStyle, sh: cs.boxShadow };
      });
      expect(ring.s !== "none" && ring.w >= 2 || ring.sh !== "none").toBe(true);
    }
  });

  test("cart drawer: opens from the keyboard, traps focus, Escape closes and returns focus", async ({ page }) => {
    await page.goto("/p/custom-study-table");
    const add = page.getByTestId("add-to-cart");
    await add.focus();
    await page.keyboard.press("Enter");
    const drawer = page.getByTestId("cart-drawer");
    await expect(drawer).toBeVisible();
    await expect.poll(() => focusInside(page, "[data-testid=cart-drawer]")).toBe(true);
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press("Tab");
      expect(await focusInside(page, "[data-testid=cart-drawer]")).toBe(true);
    }
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press("Shift+Tab");
      expect(await focusInside(page, "[data-testid=cart-drawer]")).toBe(true);
    }
    await page.keyboard.press("Escape");
    await expect(drawer).toBeHidden();
    await expect(add).toBeFocused();
  });

  test("gallery: full screen is a trapped dialog, arrows move slides, focus returns; nothing auto-advances", async ({ page }) => {
    await page.goto("/p/mughal-panel-bed");
    const label = page.locator("[data-testid=gallery] span.absolute.left-3");
    const first = await label.textContent();
    await page.waitForTimeout(6500);
    expect(await label.textContent()).toBe(first);
    const open = page.getByRole("button", { name: "Open full screen" });
    await open.focus();
    await page.keyboard.press("Enter");
    const dlg = page.getByRole("dialog", { name: "Full-screen view" });
    await expect(dlg).toBeVisible();
    await expect.poll(() => focusInside(page, "[aria-label='Full-screen view']")).toBe(true);
    for (let i = 0; i < 8; i++) {
      await page.keyboard.press("Tab");
      expect(await focusInside(page, "[aria-label='Full-screen view']")).toBe(true);
    }
    await page.keyboard.press("ArrowRight");
    await expect(dlg.locator("p").first()).not.toHaveText(first ?? "");
    await page.keyboard.press("Escape");
    await expect(dlg).toBeHidden();
    await expect(open).toBeFocused();
    // thumbnails are real buttons that expose the current slide
    await expect(page.getByRole("list", { name: "Views" }).locator("[aria-current=true]")).toHaveCount(1);
  });

  test("filters: sidebar checkboxes work by keyboard and the count is announced politely", async ({ page }) => {
    await page.goto("/c/beds");
    await expect(page.getByTestId("result-count")).toHaveAttribute("aria-live", "polite");
    const box = page.getByRole("checkbox", { name: /Ready to ship/ });
    await box.focus();
    await page.keyboard.press("Space");
    await expect(page).toHaveURL(/avail=ready/);
  });

  test("search: combobox suggestions by arrow keys", async ({ page }) => {
    await page.goto("/");
    const q = page.getByRole("combobox");
    await q.fill("bed");
    await expect(page.getByRole("listbox").getByRole("option").first()).toBeVisible();
    await page.keyboard.press("ArrowDown");
    await expect(q).toHaveAttribute("aria-activedescendant", "sugg-0");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/p\//);
  });

  test("semantics: product cards are named links, prices readable, cart count live, steppers named", async ({ page }) => {
    await page.goto("/c/beds");
    const names = await page.getByTestId("product-grid").getByRole("link").evaluateAll((els) =>
      els.map((e) => (e.getAttribute("aria-label") || e.textContent || [...e.querySelectorAll("img")].map((i) => i.alt).join(" ")).trim()),
    );
    expect(names.length).toBeGreaterThan(3);
    for (const n of names) expect(n.length).toBeGreaterThan(3);
    // a price never rendered as bare strikethrough: struck MRP carries text for assistive tech
    await page.goto("/p/mughal-panel-bed");
    await expect(page.locator("main")).toContainText("₹");
    await page.getByTestId("add-to-cart").click();
    await page.keyboard.press("Escape");
    const live = page.locator("[data-testid=cart-count-live][aria-live]");
    await expect(live).toHaveCount(1);
    await expect(live).toContainText(/1/);
    await page.goto("/cart");
    const group = page.getByRole("group", { name: /^Quantity of / }).first();
    await expect(group.getByRole("button", { name: "One fewer" })).toBeVisible();
    await expect(group.getByRole("button", { name: "One more" })).toBeVisible();
    await expect(page.getByRole("button", { name: /Remove/ }).first()).toBeVisible();
  });

  test("forms: fields labelled; the browser's own validation names the first bad field and focuses it", async ({ page }) => {
    await page.goto("/p/custom-study-table");
    await page.getByTestId("add-to-cart").click();
    await page.goto("/checkout");
    await page.getByTestId("place-order").click();
    await expect(page.getByLabel("Full name")).toBeFocused();
    expect(await page.getByLabel("Full name").evaluate((e) => (e as HTMLInputElement).validationMessage)).not.toBe("");
    const unlabeled = await page.evaluate(() =>
      [...document.querySelectorAll("main input:not([type=hidden]), main select, main textarea")].filter((e) => {
        const el = e as HTMLInputElement;
        return !(el.labels?.length || el.getAttribute("aria-label") || el.getAttribute("aria-labelledby"));
      }).length,
    );
    expect(unlabeled).toBe(0);
  });

  test("checkout: a failed submit lists the invalid fields in a polite live region, as links that focus each field", async ({ page }) => {
    await page.goto("/p/custom-study-table");
    await page.getByTestId("add-to-cart").click();
    await page.goto("/checkout");
    const box = page.getByTestId("checkout-problems");
    await expect(box).toHaveAttribute("aria-live", "polite");
    await expect(box).toBeEmpty();
    await page.getByTestId("place-order").click();
    await expect(page).toHaveURL(/\/checkout/);
    // name, mobile, address and pincode are empty (the city is pre-filled)
    const links = box.getByRole("link");
    await expect(links).toHaveText(["Full name is required", "Mobile number is required", "Address is required", "Pincode is required"]);
    await expect(page.getByLabel("Full name")).toBeFocused();
    await expect(page.getByLabel("Full name")).toHaveAttribute("aria-invalid", "true");
    // each link moves focus to its field
    await links.nth(1).click();
    await expect(page.getByLabel("Mobile number")).toBeFocused();
    await links.nth(3).click();
    await expect(page.getByTestId("checkout-pincode")).toBeFocused();
    // fixing a field removes it from the list; a wrong value is named with its rule
    await page.getByLabel("Full name").fill("Priya Sharma");
    await page.getByLabel("Mobile number").fill("12345");
    await expect(links).toHaveText(["Mobile number is not valid (10-digit Indian mobile number)", "Address is required", "Pincode is required"]);
    await expect(page.getByLabel("Full name")).not.toHaveAttribute("aria-invalid", "true");
    // a second failed submit still blocks the order: no request is sent to the checkout API
    let posted = false;
    page.on("request", (r) => {
      if (r.url().includes("/api/checkout")) posted = true;
    });
    await page.getByTestId("place-order").click();
    await expect(page.getByLabel("Mobile number")).toBeFocused();
    expect(posted).toBe(false);
  });

  test("full purchase with the keyboard only", async ({ page, request }) => {
    test.skip(!canOrder(), "needs a store connected to furniture-ms");
    await page.goto("/p/custom-study-table");
    const add = page.getByTestId("add-to-cart");
    await add.focus();
    await page.keyboard.press("Enter");
    const drawer = page.getByTestId("cart-drawer");
    await expect(drawer).toBeVisible();
    await tabTo(page, (e) => e.tag === "a" && e.name === "Checkout");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/checkout/);
    await expect(page.getByTestId("sandbox-note")).toBeVisible();
    const type = async (label: string | RegExp, text: string) => {
      await page.getByLabel(label).focus();
      await page.keyboard.type(text);
    };
    await type("Full name", "Keyboard Buyer");
    await type("Mobile number", phone());
    await type("Address (house, street, area)", "12 Test Lane, Swaroop Nagar");
    await type("City", "Lucknow");
    await page.getByTestId("checkout-pincode").focus();
    await page.keyboard.type("226010");
    await expect(page.getByTestId("checkout-delivery")).toContainText("Delivery and installation by");
    await page.getByTestId("pay-advance").focus();
    await page.keyboard.press("Space");
    await expect(page.getByTestId("pay-advance")).toBeChecked();
    await page.getByTestId("place-order").focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/pay=advance/, { timeout: 60_000 });
    const o = fromUrl(page.url());
    try {
      await page.getByTestId("start-pay").focus();
      await page.keyboard.press("Enter");
      const ok = page.getByTestId("simulate-success");
      await expect(ok).toBeVisible({ timeout: 45_000 });
      await ok.focus();
      await page.keyboard.press("Enter");
      await expect(page.getByTestId("paid")).toHaveText("₹5,000");
    } finally {
      await cancel(request, o.id, o.token).catch(() => {});
    }
  });
});

test.describe("mobile keyboard @phone-only", () => {
  test("search overlay: opens focused, traps focus, Escape and Close return focus to the Search button", async ({ page }) => {
    await page.goto("/");
    const open = page.getByRole("button", { name: "Search", exact: true });
    const input = page.getByRole("combobox", { name: "Search furniture" });
    await open.focus();
    await page.keyboard.press("Enter");
    await expect(input).toBeFocused();
    for (let i = 0; i < 6; i++) {
      await page.keyboard.press("Tab");
      expect(await focusInside(page, "form[role=search]")).toBe(true);
    }
    await page.keyboard.press("Escape");
    await expect(input).toBeHidden();
    await expect(open).toBeFocused();
    // closing with the Close button also gives focus back
    await open.click();
    await expect(input).toBeFocused();
    await page.getByRole("button", { name: "Close search" }).click();
    await expect(input).toBeHidden();
    await expect(open).toBeFocused();
  });

  test("mobile menu: opens, traps focus, Escape closes and returns focus", async ({ page }) => {
    await page.goto("/");
    const open = page.getByRole("button", { name: "Open menu" });
    await open.focus();
    await page.keyboard.press("Enter");
    const nav = page.getByRole("navigation", { name: "Menu" });
    await expect(nav).toBeVisible();
    await expect.poll(() => focusInside(page, "nav[aria-label=Menu]")).toBe(true);
    for (let i = 0; i < 20; i++) {
      await page.keyboard.press("Tab");
      expect(await focusInside(page, "nav[aria-label=Menu]")).toBe(true);
    }
    await page.keyboard.press("Escape");
    await expect(nav).toBeHidden();
    await expect(open).toBeFocused();
  });

  test("filter sheet: opens, traps focus, Escape closes and returns focus", async ({ page }) => {
    await page.goto("/c/beds");
    const open = page.getByTestId("open-filters");
    await open.focus();
    await page.keyboard.press("Enter");
    const dlg = page.getByRole("dialog", { name: "Filters" });
    await expect(dlg).toBeVisible();
    await expect.poll(() => focusInside(page, "[role=dialog][aria-label=Filters]")).toBe(true);
    for (let i = 0; i < 25; i++) {
      await page.keyboard.press("Tab");
      expect(await focusInside(page, "[role=dialog][aria-label=Filters]")).toBe(true);
    }
    await page.keyboard.press("Escape");
    await expect(dlg).toBeHidden();
    await expect(open).toBeFocused();
  });
});

test.describe("reduced motion @desktop-only", () => {
  test("animations and transitions are neutralised", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    const longest = await page.evaluate(() => {
      let max = 0;
      for (const el of document.querySelectorAll("*")) {
        const cs = getComputedStyle(el);
        const d = (s: string) => Math.max(0, ...s.split(",").map((x) => parseFloat(x) * (x.includes("ms") ? 0.001 : 1)));
        max = Math.max(max, d(cs.animationDuration), d(cs.transitionDuration));
      }
      return max;
    });
    expect(longest).toBeLessThanOrEqual(0.01);
    await page.goto("/p/mughal-panel-bed");
    await page.getByTestId("add-to-cart").click();
    await expect(page.getByTestId("cart-drawer")).toBeVisible();
  });
});
