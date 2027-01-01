import "./check-db.mjs";
import { chromium, expect } from "@playwright/test";
import { execFileSync, spawn } from "node:child_process";
import { randomBytes, randomUUID } from "node:crypto";
import { once } from "node:events";

import pg from "pg";
const schema = "wizard_" + randomBytes(8).toString("hex");
const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
const env = {
  ...process.env,
  APP_ORIGIN: "http://127.0.0.1:3000",
  PGOPTIONS: "-c search_path=" + schema,
};
const cli = (cmd) =>
  execFileSync(process.execPath, ["dist/apps/api/cli.js", cmd], {
    env,
    encoding: "utf8",
  }).trim();
const children = [];
let browser;
await db.connect();
try {
  await db.query("CREATE SCHEMA " + schema);
  cli("migrate");
  cli("migrate");
  cli("seed");
  const initial = cli("setup-token");
  for (const args of [
    ["dist/apps/api/main.js"],
    [
      "node_modules/next/dist/bin/next",
      "start",
      "apps/web",
      "-H",
      "127.0.0.1",
      "-p",
      "3002",
    ],
    ["tests/proxy.mjs"],
  ]) {
    children.push(spawn(process.execPath, args, { env, stdio: "inherit" }));
  }
  const ready = () =>
    expect
      .poll(
        async () => {
          if (children.some((c) => c.exitCode !== null))
            throw Error("Test server failed to start");
          try {
            return (await fetch(env.APP_ORIGIN + "/api/v1/admission")).ok;
          } catch {
            return false;
          }
        },
        { timeout: 30000 },
      )
      .toBe(true);
  await ready();
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
  });
  let firstPage;
  for (const login of ["first", "second"]) {
    const page = await browser.newPage({ baseURL: env.APP_ORIGIN });
    const password = randomUUID();
    await page.goto("/en/login");
    if (login === "first") {
      await page.locator('[name="name"]').fill("Test Garden");
      await page.locator('[name="timeZone"]').selectOption("Europe/Berlin");
    } else await page.getByRole("button", { name: "Create account" }).click();
    await page
      .locator('[name="token"]')
      .fill(login === "first" ? initial : cli("invite"));
    await page.locator('[name="login"]').fill(login);
    await page.locator('[name="password"]').fill(password);
    await page.locator('form button[type="submit"]').click();
    await expect(page.getByRole("status")).toContainText("Account created", {
      timeout: 10000,
    });
    await page.locator("#login").fill(login);
    await page.locator("#password").fill(password);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/dashboard$/, { timeout: 15000 });
    await expect(page.getByText(/Europe\/Berlin/)).toBeVisible();
    if (login === "first") {
      firstPage = page;
      const stopped = once(children[0], "exit");
      children[0].kill();
      await stopped;
      children[0] = spawn(process.execPath, ["dist/apps/api/main.js"], {
        env,
        stdio: "inherit",
      });
      await ready();
      const counts = await db.query(
        "select (select count(*)::int from " +
          schema +
          ".owner where admin) admins, (select count(*)::int from " +
          schema +
          ".gardens) gardens",
      );
      expect(counts.rows[0]).toEqual({ admins: 1, gardens: 1 });
      expect(
        await (await page.request.get("/api/v1/admission")).json(),
      ).toEqual({ mode: "invite" });
    } else {
      const name = "private-" + randomUUID();
      const response = await page.request.post("/api/v1/plants", {
        headers: { Origin: env.APP_ORIGIN, "X-Plant-Request": "1" },
        data: {
          name,
          intervalDays: 7,
          icon: "leaf",
          description: "",
          lastWateredOn: "2025-01-01",
        },
      });
      expect(response.status()).toBe(201);
      const path = "/en/wiki/" + (await response.json()).id;
      expect(await (await page.request.get(path)).text()).toContain(name);
      const other = await firstPage.request.get(path);
      expect(await other.text()).not.toContain(name);
      expect((await firstPage.request.get("/api/v1/plants")).status()).toBe(
        200,
      );
    }
  }
  const row = await db.query(
    "SELECT count(distinct garden_id)::int AS n FROM " +
      schema +
      ".memberships",
  );
  expect(row.rows[0].n).toBe(2);
  console.log(
    "ID01.1 ID02.1 setup, registration and two private gardens passed",
  );
} finally {
  await browser?.close();
  await Promise.all(
    children.map(async (child) => {
      if (child.exitCode === null && child.signalCode === null) {
        const exited = once(child, "exit");
        child.kill();
        await exited;
      }
    }),
  );
  await db.query("DROP SCHEMA IF EXISTS " + schema + " CASCADE");
  await db.end();
}
