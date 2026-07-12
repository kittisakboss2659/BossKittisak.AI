import { test, expect } from "@playwright/test";

test("login rejects incorrect credentials without leaking whether the account exists", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Email", { exact: true }).fill("nonexistent-e2e-test@example.com");
  await page.getByLabel("Password", { exact: true }).fill("wrong-password-123");
  await page.getByRole("button", { name: "Sign in" }).click();

  await expect(page.getByText("Email or password is incorrect.")).toBeVisible({ timeout: 15_000 });
});

test("register API rejects a password shorter than the minimum (server-side, bypassing client HTML5 validation)", async ({ request }) => {
  const response = await request.post("/api/auth/register", {
    data: { email: "e2e-weak-password@example.com", password: "12345" },
  });
  expect(response.status()).toBe(400);
  const payload = (await response.json()) as { error?: string };
  expect(payload.error).toMatch(/at least/i);
});

test("forgot password shows a neutral confirmation regardless of whether the email exists", async ({ page }) => {
  await page.goto("/forgot-password");
  await page.getByLabel("Email").fill("nonexistent-e2e-test@example.com");
  await page.getByRole("button", { name: /send reset instructions/i }).click();

  await expect(page.getByText(/password reset instructions have been sent/i)).toBeVisible({ timeout: 15_000 });
});
