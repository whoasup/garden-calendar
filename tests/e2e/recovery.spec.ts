import { test, expect } from "@playwright/test";
test("I01 T01 A02 C02 Russian login, system theme and offline directory", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/ru/login");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "mocha");
  await page.getByRole("button", { name: "Включить Latte" }).click();
  await page.locator("#login").fill("owner");
  await page.locator("#password").fill(process.env.TEST_PASS!);
  await page.getByRole("button", { name: "Войти" }).click();
  await page.route("**/api/v1/species*", (r) => r.abort());
  await page.getByRole("button", { name: "Добавить растение" }).first().click();
  const modal = page.getByRole("dialog");
  await expect(modal.getByRole("button", { name: "Повторить" })).toBeVisible();
  await modal.getByRole("button", { name: "Добавить вручную" }).click();
  await expect(modal.locator("#name")).toBeEnabled();
  page.once("dialog", (d) => d.accept());
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Выйти" }).click();
  await expect(page).toHaveURL(/\/ru$/);
  await expect(page.locator("html")).toHaveAttribute("data-theme", "latte");
});
test("I02 K03 K04 protect drafts and redirect after expiry", async ({
  page,
  context,
}) => {
  const headers = { Origin: process.env.APP_ORIGIN!, "X-Plant-Request": "1" };
  await context.request.post("/api/v1/auth/login", {
    headers,
    data: { login: "owner", password: process.env.TEST_PASS },
  });
  const name = "PrivateMarker" + Date.now();
  const r = await context.request.post("/api/v1/plants", {
    headers,
    data: {
      name,
      description: "",
      icon: "leaf",
      lastWateredOn: "2020-02-29",
      intervalDays: 4,
    },
  });
  const { id } = await r.json();
  await page.goto("/en/wiki/" + id + "/edit");
  const longNote = "x".repeat(10001);
  const notes = page.locator("#careNotes");
  await notes.fill(longNote);
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.locator("form").getByRole("alert")).toContainText("10,000");
  await expect(notes).toHaveValue(longNote);
  expect(
    (
      await context.request.patch("/api/v1/plants/" + id, {
        headers: { ...headers, "X-Plant-Version": "1" },
        data: {
          name,
          description: "",
          icon: "leaf",
          intervalDays: 4,
          careNotes: longNote,
        },
      })
    ).status(),
  ).toBe(400);
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByText("No care notes yet")).toBeVisible();
  await page.getByRole("link", { name: "Edit plant" }).click();
  await notes.fill("Unsaved");
  page.once("dialog", (d) => d.dismiss());
  await page.getByRole("button", { name: "Change language" }).click();
  await expect(page.locator("#careNotes")).toHaveValue("Unsaved");
  await context.request.post("/api/v1/auth/logout", { headers });
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page).toHaveURL(/\/en\/login\?returnTo=/);
  expect(page.url()).not.toContain("Unsaved");
  await expect(page.locator("#careNotes")).toHaveCount(0);
  for (const path of [
    "/en",
    "/ru",
    "/sitemap.xml",
    "/en/wiki/" + id,
    "/ru/dashboard",
  ]) {
    expect(
      (await (await context.request.get(path)).text()).includes(name),
    ).toBe(false);
  }
  await context.request.post("/api/v1/auth/login", {
    headers,
    data: { login: "owner", password: process.env.TEST_PASS },
  });
  expect(
    (
      await context.request.delete("/api/v1/plants/" + id, {
        headers: { ...headers, "X-Plant-Version": "1" },
      })
    ).status(),
  ).toBe(204);
});
