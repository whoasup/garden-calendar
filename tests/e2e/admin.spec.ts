import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
test("ID04 ID12 admin panel creates, grants, revokes and blocks", async ({
  page,
  baseURL,
}) => {
  const login = "fern-" + randomUUID().slice(0, 6);
  expect(
    (
      await page.request.post("/api/v1/auth/login", {
        headers: { Origin: baseURL!, "X-Plant-Request": "1" },
        data: { login: "owner", password: process.env.TEST_PASS },
      })
    ).ok(),
  ).toBe(true);
  await page.goto("/ru/profile");
  await page.getByRole("link", { name: "Управление сервером" }).click();
  await page.locator("#new-login").fill(login);
  await page.locator("#new-secret").fill(randomUUID());
  await page.getByRole("button", { name: "Создать аккаунт" }).click();
  await page.locator("#admin-search").fill(login);
  const row = page.locator(".account-row").filter({ hasText: login });
  page.on("dialog", (d) => d.accept());
  for (const name of [
    "Назначить администратором",
    "Снять права",
    "Заблокировать",
    "Разблокировать",
  ]) {
    await row.getByRole("button", { name, exact: true }).click();
  }
  await expect(
    row.getByRole("button", { name: "Заблокировать", exact: true }),
  ).toBeVisible();
  await page.setViewportSize({ width: 360, height: 800 });
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(360);
});
