import { test, expect } from "@playwright/test";
test("A02 A03 A04 owner can sign in and out", async ({ page }) => {
  await page.goto("/en/dashboard");
  await expect(page).toHaveURL(/login/);
  await page.getByLabel("Username").fill("owner");
  await page.locator("#password").fill(process.env.TEST_PASS!);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/dashboard$/);
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/en$/);
  await page.goto("/ru/dashboard");
  await expect(page).toHaveURL(/ru\/login/);
});
