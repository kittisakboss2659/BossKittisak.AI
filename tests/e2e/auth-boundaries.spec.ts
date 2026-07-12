import { test, expect } from "@playwright/test";

const PROTECTED_PAGES = ["/dashboard", "/portfolio", "/settings", "/admin", "/admin/integrations", "/admin/ai-settings"];

for (const path of PROTECTED_PAGES) {
  test(`${path} redirects an anonymous visitor to login`, async ({ page }) => {
    await page.goto(path);
    await expect(page).toHaveURL(new RegExp(`/login\\?next=${encodeURIComponent(path).replace(/\//g, "\\/")}`));
    await expect(page.getByRole("heading", { name: "Login" })).toBeVisible();
  });
}

const PROTECTED_APIS = [
  "/api/portfolio",
  "/api/portfolio/transactions",
  "/api/portfolio/holdings",
  "/api/portfolio/advisor",
  "/api/watchlist",
  "/api/profile",
  "/api/dashboard/user-data",
  "/api/admin/stats",
  "/api/admin/integrations",
  "/api/admin/ai-settings",
  "/api/alerts",
];

for (const path of PROTECTED_APIS) {
  test(`GET ${path} returns 401 for an anonymous request`, async ({ request }) => {
    const response = await request.get(path);
    expect(response.status()).toBe(401);
  });
}
