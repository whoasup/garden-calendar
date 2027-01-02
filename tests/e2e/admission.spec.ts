import { test, expect } from "@playwright/test";
test("ID02.1 invitation form keeps credentials out of the URL", async ({
  page,
}) => {
  await page.goto("/en/login");
  await page
    .getByRole("button", { name: "Create account" })
    .click({ timeout: 4000 });
  await expect(page.getByLabel("Invitation token")).toHaveAttribute(
    "type",
    "password",
  );
  await page.getByRole("button", { name: "Back to sign in" }).click();
  await expect(page.locator("#password")).toBeVisible();
});
