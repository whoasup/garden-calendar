import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
test("ID11.1 privacy preview and local lookup", async ({ page, baseURL }) => {
  const login = "iris-" + randomUUID().slice(0, 6),
    password = randomUUID();
  const token = execFileSync(
    process.execPath,
    ["dist/apps/api/cli.js", "invite"],
    { encoding: "utf8" },
  ).trim();
  const headers = { Origin: baseURL!, "X-Plant-Request": "1" };
  for (const [path, data] of [
    ["register", { login, password, token }],
    ["auth/login", { login, password }],
  ] as const) {
    expect(
      (await page.request.post("/api/v1/" + path, { headers, data })).ok(),
    ).toBe(true);
  }
  await page.goto("/ru/dashboard");
  await page.getByRole("link", { name: "Профиль", exact: true }).click();
  await expect(page.getByText("Профиль скрыт")).toBeVisible();
  await page.getByRole("button", { name: "Подготовить экспорт" }).click();
  await expect(page.getByRole("link", { name: "Скачать JSON" })).toBeVisible({
    timeout: 15000,
  });
  await expect(page.getByRole("link", { name: "Скачать CSV" })).toBeVisible();
  await page.getByLabel("Имя в профиле").fill("Ирина");
  await page.getByLabel("О себе", { exact: true }).fill("Мой сад");
  await page.getByLabel("Разрешить поиск по логину").check();
  await page.getByLabel("Показывать имя").check();
  await page.getByRole("button", { name: "Сохранить профиль" }).click();
  await expect(page.getByText("Профиль сохранён")).toBeVisible();
  await page.reload();
  await page.locator("#lookup").fill(login);
  await page.getByRole("button", { name: "Найти", exact: true }).click();
  await expect(page.locator("#result")).toContainText("Ирина");
  await expect(page.locator("#result")).not.toContainText("Мой сад");
  await page.setViewportSize({ width: 360, height: 800 });
  const link = page.getByRole("link", { name: "Скачать CSV" });
  const action = (await page
    .getByRole("button", { name: "Подготовить экспорт" })
    .boundingBox())!;
  expect((await link.boundingBox())!.y).toBeGreaterThanOrEqual(
    action.y + action.height,
  );
  expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(360);
});
