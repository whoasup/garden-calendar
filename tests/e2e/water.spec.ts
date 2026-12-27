import { test, expect } from "@playwright/test";
test("D01 D02 D03 W01–W03 mobile owner records and undoes a watering", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const name = "Cactus " + Date.now();
  await page.goto("/en/login");
  await page.getByLabel("Username").fill("owner");
  await page.locator("#password").fill(process.env.TEST_PASS!);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.getByRole("button", { name: "Add plant" }).first().click();
  const modal = page.getByRole("dialog");
  await modal.getByRole("button", { name: "Add manually" }).click();
  await modal.locator("#name").fill(name);
  await modal.locator("#intervalDays").fill("7");
  await modal.locator("#lastWateredOn").fill("2021-02-01");
  await modal.getByRole("button", { name: "Save" }).click();
  const card = page.locator("article").filter({ hasText: name });
  await expect(card).toContainText("Overdue");
  await page.getByRole("button", { name: /Overdue/ }).click();
  await card.getByRole("button", { name: "Water " + name }).click();
  await expect(card).toHaveCount(0);
  await page.getByRole("button", { name: "Undo", exact: true }).click();
  await expect(card).toBeVisible();
  await card.getByRole("button", { name: "Watering history" }).click();
  await modal.getByRole("button", { name: "Correct date" }).click();
  await modal.locator("input[type=date]").fill("2021-02-03");
  await modal.getByRole("button", { name: "Save" }).click();
  await expect(modal.locator("time")).toHaveAttribute("datetime", "2021-02-03");
  await page.keyboard.press("Escape");
  await card.getByRole("button", { name: "Delete", exact: true }).click();
  await modal.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(card).toHaveCount(0);
});
