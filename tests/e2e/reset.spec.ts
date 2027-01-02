import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
test("ID10.1 one-time local reset stays out of requests and keeps account access", async ({
  page,
  baseURL,
}) => {
  const login = "recover-" + randomUUID();
  const cli = (...args: string[]) =>
    execFileSync(process.execPath, ["dist/apps/api/cli.js", ...args], {
      encoding: "utf8",
    }).trim();
  const headers = { Origin: baseURL!, "X-Plant-Request": "1" };
  const result = await page.request.post("/api/v1/register", {
    headers,
    data: { token: cli("invite"), login, password: randomUUID() },
  });
  expect(result.ok()).toBe(true);
  const url = cli("reset-link", login, "ru");
  const password = randomUUID();
  await page.goto(url);
  await expect(page).toHaveURL(baseURL + "/ru/reset");
  await page.locator("#new-password").fill(password);
  await page.locator("#repeat-password").fill(password);
  await page.getByRole("button", { name: "Сохранить пароль" }).click();
  await page.waitForURL(/ru\/login$/);
  await page.locator("#login").fill(login);
  await page.locator("#password").fill(password);
  await page.getByRole("button", { name: "Войти", exact: true }).click();
  await page.waitForURL(/dashboard$/);
});
