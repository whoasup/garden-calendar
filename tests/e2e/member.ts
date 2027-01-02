import { expect, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
export async function newMember(page: Page, baseURL: string) {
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
  return { login, password, headers };
}
