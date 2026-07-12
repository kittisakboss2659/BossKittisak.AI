import { test, expect } from "@playwright/test";

const PUBLIC_PAGES = ["/", "/markets", "/scanner", "/ai-picks", "/analysis", "/ai-chat", "/login", "/register", "/forgot-password"];

for (const path of PUBLIC_PAGES) {
  test(`${path} loads with no console errors`, async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });

    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    expect(errors).toEqual([]);
  });
}

test("home page never shows a raw i18n key", async ({ page }) => {
  await page.goto("/");
  const bodyText = await page.textContent("body");
  // A leaked translation key looks like "namespace.key" with no spaces;
  // this regression test guards against the exact bug fixed in an earlier sprint.
  expect(bodyText).not.toMatch(/\bhero\.stat\.[A-Za-z]+\b/);
  expect(bodyText).not.toMatch(/\basset\.addToWatchlist\b/);
});

test("markets page shows real translated button text, not a raw key", async ({ page }) => {
  await page.goto("/markets");
  await expect(page.getByText("Add to Watchlist").first()).toBeVisible({ timeout: 15_000 });
});
