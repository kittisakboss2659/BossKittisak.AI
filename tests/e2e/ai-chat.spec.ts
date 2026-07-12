import { test, expect } from "@playwright/test";

// Serial: the rate-limit test intentionally exhausts the shared per-IP bucket
// that /api/ai-chat uses, which would otherwise race with the other tests in
// this file if run in parallel across workers (all originate from the same
// local test-runner IP).
test.describe.configure({ mode: "serial" });

test("Boss AI Chat sends a message and shows the honest unavailable state when Gemini is not configured", async ({ page }) => {
  await page.goto("/ai-chat");
  await expect(page.getByRole("heading", { name: "Boss AI Chat" })).toBeVisible();

  const input = page.getByLabel("Ask Boss AI…");
  await input.fill("How is BTC doing?");
  await page.getByRole("button", { name: "Send" }).click();

  // No GEMINI_API_KEY is configured in the test environment, so the reply
  // must be the explicit unavailable message — never a fabricated answer.
  await expect(page.getByText(/GEMINI_API_KEY/)).toBeVisible({ timeout: 15_000 });
});

test("POST /api/ai-chat rejects an empty message", async ({ request }) => {
  const response = await request.post("/api/ai-chat", { data: { message: "" } });
  expect(response.status()).toBe(400);
});

test("POST /api/ai-chat enforces a rate limit after repeated requests", async ({ request }) => {
  let lastStatus = 200;
  for (let i = 0; i < 12; i++) {
    const response = await request.post("/api/ai-chat", { data: { message: `test message ${i}` } });
    lastStatus = response.status();
    if (lastStatus === 429) break;
  }
  expect(lastStatus).toBe(429);
});
