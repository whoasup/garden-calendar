import { test, expect } from "@playwright/test";
import { newMember } from "./member";
test("ID11.2 preferences sync on another device", async ({
  page,
  baseURL,
  browser,
}) => {
  const { login, password, headers } = await newMember(page, baseURL!);
  const other = await browser.newPage({ baseURL });
  try {
    expect(
      (
        await other.request.post("/api/v1/auth/login", {
          headers,
          data: { login, password },
        })
      ).ok(),
    ).toBe(true);
    await other.goto("/en/profile");
    await page.goto("/en/profile");
    const prefs = {
      locale: "ru",
      theme: "mocha",
      timeZone: "Pacific/Honolulu",
      weekStart: "sun",
      dateFormat: "iso",
      hourCycle: "h12",
    };
    for (const [key, v] of Object.entries(prefs))
      await page.locator("#pref-" + key).selectOption(v);
    await page.locator("#save-prefs").click();
    await page.waitForURL(/ru\/profile$/);
    await other.bringToFront();
    await other.evaluate(() => window.dispatchEvent(new Event("focus")));
    await other.waitForURL(/ru\/profile$/);
    for (const [key, v] of Object.entries(prefs))
      await expect(other.locator("#pref-" + key)).toHaveValue(v);
    await expect(other.locator("html")).toHaveAttribute("data-theme", "mocha");
  } finally {
    await other.close();
  }
});
