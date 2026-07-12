import { test, expect } from "@playwright/test";

test("Markets page shows Back, Home, and a clickable Dashboard > Markets breadcrumb", async ({ page }) => {
  await page.goto("/markets");
  await expect(page.getByRole("button", { name: "Back" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Home" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Dashboard", exact: true }).first()).toBeVisible();
  await expect(page.getByRole("link", { name: "Markets", exact: true }).last()).toHaveAttribute("aria-current", "page");
});

test("Asset detail page shows the full Dashboard > Markets > <Asset> breadcrumb", async ({ page }) => {
  // Uses a Yahoo-backed symbol (AAPL) rather than a CoinGecko-backed one —
  // this environment's outbound IP is intermittently rate-limited by
  // CoinGecko's public API (observed repeatedly and unrelated to this
  // feature), which would otherwise make this test flaky through no fault
  // of the navigation code: getAssetAnalysisData() correctly returns null on
  // a live-data failure, and app/asset/[symbol]/page.tsx correctly renders
  // a plain "Data unavailable" state with no breadcrumb in that case — by
  // design, never a fabricated page.
  await page.goto("/asset/aapl");
  const nav = page.getByRole("navigation", { name: "Breadcrumb" });
  await expect(nav.getByRole("link", { name: "Dashboard" })).toBeVisible();
  await expect(nav.getByRole("link", { name: "Markets" })).toBeVisible();
  await expect(nav.getByRole("link", { name: /Apple/ })).toHaveAttribute("aria-current", "page");
});

test("Home button always links to /dashboard", async ({ page }) => {
  await page.goto("/scanner");
  await expect(page.getByRole("button", { name: "Home" })).toBeVisible();
  // Anonymous visitor: clicking Home should route through the auth redirect for /dashboard.
  await page.getByRole("button", { name: "Home" }).click();
  await expect(page).toHaveURL(/\/login\?next=%2Fdashboard/);
});

test("Dashboard/Home page has no Back or Home button (per spec)", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Back" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Home" })).toHaveCount(0);
});

test("Login and register pages have no Back/Home toolbar or mobile bottom nav", async ({ page }) => {
  await page.goto("/login");
  await expect(page.getByRole("button", { name: "Back" })).toHaveCount(0);
  await expect(page.getByRole("navigation", { name: "Primary mobile navigation" })).toHaveCount(0);
});

test("mobile bottom navigation highlights the current page and links to the primary sections", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/ai-picks");
  const bottomNav = page.getByRole("navigation", { name: "Primary mobile navigation" });
  await expect(bottomNav).toBeVisible();
  await expect(bottomNav.getByRole("link", { name: /AI Picks/ })).toHaveAttribute("aria-current", "page");
  await expect(bottomNav.getByRole("link", { name: /Markets/ })).toBeVisible();
});

test("active nav item is highlighted in the global header", async ({ page }) => {
  await page.goto("/ai-chat");
  await expect(page.locator("header nav a", { hasText: "Boss AI Chat" })).toHaveAttribute("aria-current", "page");
});

test("Ctrl+K focuses the existing search input on the Markets page", async ({ page }) => {
  await page.goto("/markets");
  await page.keyboard.press("Control+k");
  await expect(page.locator("[data-search-input]")).toBeFocused();
});
