import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { Secret, TOTP } from "otpauth";
test("ID09 ID14 enroll, recover, revoke and return to login", async ({
  page,
  baseURL,
}) => {
  const login = "member-" + randomUUID(),
    password = randomUUID();
  const token = execFileSync(
    process.execPath,
    ["dist/apps/api/cli.js", "invite"],
    { encoding: "utf8" },
  ).trim();
  const created = await page.request.post("/api/v1/register", {
    headers: { Origin: baseURL!, "X-Plant-Request": "1" },
    data: { login, password, token },
  });
  expect(created.ok()).toBe(true);
  async function enter() {
    await page.goto("/en/login");
    await page.locator("#login").fill(login);
    await page.locator("#password").fill(password);
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
  }
  await enter();
  await page.getByRole("link", { name: "Security" }).click();
  await page.getByRole("button", { name: "Set up authenticator" }).click();
  await page.locator("#security-password").fill(password);
  await page.getByRole("button", { name: "Continue" }).click();
  const secret = await page.locator("#totp-secret").innerText();
  await page.locator("#security-password").fill(password);
  await page
    .locator("#security-code")
    .fill(new TOTP({ secret: Secret.fromBase32(secret) }).generate());
  await page.getByRole("button", { name: "Enable verification" }).click();
  const codes = page.locator(".backup-grid code");
  await expect(codes).toHaveCount(10);
  const first = await codes.first().innerText();
  await page.getByRole("button", { name: "Saved my codes" }).click();
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await page.waitForURL(/\/en$/);
  await enter();
  await page.locator("#factor-code").fill(first);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.waitForURL(/dashboard$/);
  await page.goto("/ru/security");
  await page.getByRole("button", { name: "Выйти на всех устройствах" }).click();
  await page.getByRole("button", { name: "Подтвердить выход" }).click();
  await page.waitForURL(/\/ru$/);
  await page.goto("/ru/security");
  await expect(page).toHaveURL(/login/);
});
