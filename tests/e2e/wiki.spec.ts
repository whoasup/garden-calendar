import { test, expect } from "@playwright/test";
test("K01–K04 Wiki renders privately, edit propagates, scripts optional for reading", async ({
  browser,
  page,
  context,
}) => {
  const name = "Fern " + Date.now(),
    note = "Care <strong>only</strong>\nKeep this note";
  await page.goto("/en/login");
  await page.getByLabel("Username").fill("owner");
  await page.locator("#password").fill(process.env.TEST_PASS!);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "My garden" })).toBeVisible();
  const headers = { Origin: process.env.APP_ORIGIN!, "X-Plant-Request": "1" };
  const result = await context.request.post("/api/v1/plants", {
    headers,
    data: {
      name,
      icon: "sprout",
      description: "From the kitchen",
      intervalDays: 7,
      lastWateredOn: "2021-03-10",
    },
  });
  expect(result.status()).toBe(201);
  const { id } = await result.json();
  const href = "/en/wiki/" + id;
  await page.goto("/en/wiki");
  await page.getByRole("link", { name: new RegExp(name) }).click();
  await expect(page).toHaveURL(new RegExp(href + "$"));
  await page.getByRole("link", { name: "Edit plant" }).click();
  await page.locator("#careNotes").fill(note);
  await page.locator("#intervalDays").fill("5");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page).toHaveURL(new RegExp(href + "$"));
  await expect(page.getByText(note)).toBeVisible();
  await page.getByRole("button", { name: "Change language" }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "ru");
  await expect(page.getByText(note)).toBeVisible();
  await page.getByRole("button", { name: "Сменить язык" }).click();
  await expect(page).toHaveURL(/\/en\/wiki\//);
  await page.goto("/en/dashboard");
  await expect(page.locator("article").filter({ hasText: name })).toContainText(
    "Every 5 days",
  );
  const raw = await browser.newContext({
    javaScriptEnabled: false,
    storageState: await context.storageState(),
    baseURL: process.env.APP_ORIGIN,
  });
  const html = await raw.newPage();
  for (const l of ["en", "ru"]) {
    for (const suffix of ["/wiki", "/wiki/" + id, "/wiki/" + id + "/edit"]) {
      const r = await html.goto("/" + l + suffix);
      expect(r?.status()).toBe(200);
      expect(r?.headers()["cache-control"]).toMatch(/no-store/);
      if (suffix.endsWith("edit")) {
        await expect(html.locator("#name")).toHaveValue(name);
        await expect(html.locator("#careNotes")).toHaveValue(note);
      } else await expect(html.getByText(name, { exact: true })).toBeVisible();
    }
  }
  await raw.close();
  const guest = await browser.newPage({ baseURL: process.env.APP_ORIGIN });
  await guest.goto(href);
  await expect(guest).toHaveURL(/login/);
  expect(await guest.content()).not.toContain(name);
  await guest.close();
  await context.request.delete("/api/v1/plants/" + id, {
    headers: { ...headers, "X-Plant-Version": "2" },
  });
  expect((await page.goto(href))?.status()).toBe(404);
  await page.goto("/en/wiki");
  await expect(page.getByText(name, { exact: true })).toHaveCount(0);
  await expect(
    page.getByText("Your added plants will appear here."),
  ).toBeVisible();
  await page.getByRole("link", { name: "Add plant" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
});
