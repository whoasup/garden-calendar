import { test, expect } from "@playwright/test";
test("I01 I02 L01 T01 routes, preference and appearance", async ({ page }) => {
  await page.goto("/en");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Water on time",
  );
  await page.getByRole("button", { name: "Switch to Mocha" }).click();
  await page.getByRole("button", { name: "Change language" }).click();
  await expect(page).toHaveURL(/\/ru$/);
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "ru");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "mocha");
  await page.getByRole("button", { name: "Включить Latte" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "latte");
});
