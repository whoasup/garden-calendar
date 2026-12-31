import { test, expect } from "@playwright/test";
test("Language fallback, private deep links and no-script marketing", async ({
  browser,
  baseURL,
}) => {
  const ctx = await browser.newContext({
    locale: "ru-RU",
    javaScriptEnabled: false,
    baseURL,
  });
  const guest = await ctx.newPage();
  await guest.goto("/");
  await expect(guest).toHaveURL(/\/ru$/);
  await expect(guest.getByRole("heading", { level: 1 })).toContainText(
    "Поливайте",
  );
  await expect(
    guest.getByRole("link", { name: "Вход для владельца" }),
  ).toHaveAttribute("href", "/ru/login");
  await guest.goto("/en");
  await expect(guest.locator("html")).toHaveAttribute("lang", "en");
  await expect(guest.getByRole("heading", { level: 1 })).toContainText(
    "Water on time",
  );
  await expect(
    guest.getByRole("link", { name: "Owner sign-in" }),
  ).toHaveAttribute("href", "/en/login");
  expect((await guest.goto("/fr/wiki"))?.status()).toBe(404);
  await ctx.close();
  const de = await browser.newContext({ locale: "de-DE", baseURL });
  const page = await de.newPage();
  await page.goto("/");
  await expect(page).toHaveURL(/\/en$/);
  await page.goto("/ru/wiki");
  await expect(page).toHaveURL(/ru\/login/);
  await page.getByRole("button", { name: "Сменить язык" }).click();
  await page.locator("#login").fill("owner");
  await page.locator("#password").fill(process.env.TEST_PASS!);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/en\/wiki$/);
  await page.goto("/ru");
  await expect(page).toHaveURL(/\/ru\/dashboard$/);
  await de.close();
});
test("Parallel sessions, stale editor and logout isolation", async ({
  browser,
  page,
  baseURL,
}) => {
  const other = await browser.newContext({ baseURL });
  const headers = { Origin: process.env.APP_ORIGIN!, "X-Plant-Request": "1" };
  for (const ctx of [page.context(), other]) {
    const login = await ctx.request.post("/api/v1/auth/login", {
      headers,
      data: { login: "owner", password: process.env.TEST_PASS },
    });
    expect(login.status()).toBe(200);
  }
  const result = await other.request.post("/api/v1/plants", {
    headers,
    data: {
      name: "Daisy",
      description: "private marker",
      lastWateredOn: "2022-03-10",
      icon: "flower",
      intervalDays: 5,
    },
  });
  const { id } = await result.json();
  const api = "/api/v1/plants/" + id;
  await page.goto("/en/wiki/" + id + "/edit");
  await expect(page.getByRole("button", { name: "Save" })).toBeEnabled();
  await page.locator("#careNotes").fill("Local draft");
  const write = await other.request.post(api + "/waterings", {
    headers: { ...headers, "X-Plant-Version": "1" },
    data: { mode: "manual", wateredOn: "2022-03-12" },
  });
  expect(write.status()).toBe(200);
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.locator("form").getByRole("alert")).toContainText(
    "Another device",
  );
  await expect(page.locator("#careNotes")).toHaveValue("Local draft");
  await page.getByRole("button", { name: "Keep editing" }).click();
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Local draft")).toBeVisible();
  const card = await (await other.request.get(api)).json();
  expect(card.lastWateredOn).toBe("2022-03-12");
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/en$/);
  await page.goBack();
  await expect(page.getByText("Local draft")).toHaveCount(0);
  expect((await page.request.get(api)).status()).toBe(401);
  expect(
    (
      await other.request.delete(api, {
        headers: { ...headers, "X-Plant-Version": "3" },
      })
    ).status(),
  ).toBe(204);
  await other.close();
});
test("Q01 phone changes become visible on desktop resume", async ({
  browser,
  baseURL,
  page,
}) => {
  const phone = await browser.newContext({
    baseURL,
    viewport: { width: 360, height: 800 },
    hasTouch: true,
  });
  const headers = { Origin: process.env.APP_ORIGIN!, "X-Plant-Request": "1" };
  for (const ctx of [page.context(), phone]) {
    expect(
      (
        await ctx.request.post("/api/v1/auth/login", {
          headers,
          data: { login: "owner", password: process.env.TEST_PASS },
        })
      ).ok(),
    ).toBeTruthy();
  }
  await page.goto("/en/dashboard");
  await expect(
    page.getByRole("button", { name: "Add plant" }).first(),
  ).toBeVisible();
  const name = "Phone " + Date.now();
  const created = await phone.request.post("/api/v1/plants", {
    headers,
    data: {
      name,
      description: "",
      lastWateredOn: "2022-03-10",
      icon: "flower",
      intervalDays: 5,
    },
  });
  const { id } = await created.json();
  const tab = await phone.newPage();
  await tab.goto("/en/dashboard");
  await tab.getByRole("button", { name: "Water " + name }).tap();
  await expect(
    tab.getByRole("button", { name: "Undo", exact: true }),
  ).toBeVisible();
  await page.bringToFront();
  await page.evaluate(() =>
    document.dispatchEvent(new Event("visibilitychange", { bubbles: true })),
  );
  const card = page.locator("article").filter({ hasText: name });
  await expect(card).toBeVisible();
  await card.getByRole("button", { name: "Watering history" }).click();
  await expect(page.locator("[role=dialog] time")).toHaveCount(2);
  expect(
    (
      await phone.request.delete("/api/v1/plants/" + id, {
        headers: { ...headers, "X-Plant-Version": "2" },
      })
    ).status(),
  ).toBe(204);
  await phone.close();
});
