import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
const sizes = [
  320, 360, 390, 639, 640, 768, 959, 960, 1024, 1279, 1280, 1440, 1920,
];
async function layout(page: Page, label: string) {
  for (const width of sizes) {
    await page.setViewportSize({ width, height: width < 500 ? 815 : 940 });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect
      .soft(overflow, label + " " + width + "px overflow")
      .toBeLessThanOrEqual(0);
  }
}
async function axe(page: Page, label: string) {
  const result = await new AxeBuilder({ page }).analyze();
  const failures = result.violations
    .filter((x) => ["critical", "serious"].includes(x.impact || ""))
    .map((x) => [
      x.id,
      x.nodes.slice(0, 3).map((n) => [n.target, n.failureSummary]),
    ]);
  expect.soft(failures, label + " serious/critical violations").toEqual([]);
}
test("Responsive and accessible pages, both themes and languages", async ({
  page,
  context,
  browserName,
}) => {
  test.setTimeout(150000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (/hydrat|MISSING_MESSAGE|INVALID_MESSAGE/i.test(m.text()))
      errors.push(m.text());
  });
  const snap = async (name: string, width = 1280) => {
    if (browserName !== "chromium" || !process.env.SNAP_DIR) return;
    await page.setViewportSize({ width, height: width < 600 ? 840 : 860 });
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({
      path: process.env.SNAP_DIR + "/" + name + ".png",
      fullPage: true,
    });
  };
  await page.goto("/en");
  await snap("landing");
  await layout(page, "landing");
  await axe(page, "landing");
  await page.getByRole("button", { name: "Switch to Mocha" }).click();
  await page.goto("/ru");
  await snap("mobile", 390);
  await layout(page, "ru landing");
  await axe(page, "ru landing");
  await page.goto("/ru/login");
  await layout(page, "login");
  await axe(page, "login");
  await snap("login");
  await page.locator("#login").fill("owner");
  await page.locator("#password").fill(process.env.TEST_PASS!);
  await page
    .locator("form button[type=submit],form button:not([type])")
    .last()
    .click();
  await expect(page).toHaveURL(/\/ru\/dashboard$/);
  const headers = { Origin: process.env.APP_ORIGIN!, "X-Plant-Request": "1" };
  const ids = [];
  const day = new Date(Date.now() + 3 * 3600000).toISOString().slice(0, 10);
  const offset = (n: number) =>
    new Date(Date.parse(day) - n * 86400000).toISOString().slice(0, 10);
  for (const [name, icon, intervalDays, days, description] of [
    ["Monstera", "leaf", 7, 9, "Living room · East window"],
    ["Алоэ вера", "sprout", 10, 10, "Кухня"],
    ["Ficus lyrata", "tree-deciduous", 5, 3, "Studio"],
    ["Гибискус", "flower", 4, 1, "У окна"],
  ] as const) {
    const r = await context.request.post("/api/v1/plants", {
      headers,
      data: {
        name,
        icon,
        intervalDays,
        lastWateredOn: offset(days),
        description,
      },
    });
    expect(r.status()).toBe(201);
    ids.push((await r.json()).id);
  }
  await page.reload();
  await expect(page.locator("article").first()).toBeVisible();
  await snap("dashboard", 1440);
  await snap("garden-mobile", 390);
  const long = await context.request.post("/api/v1/plants", {
    headers,
    data: {
      name: "W".repeat(80),
      icon: "flower",
      intervalDays: 7,
      lastWateredOn: day,
      description: "x".repeat(2000),
    },
  });
  ids.push((await long.json()).id);
  await page.reload();
  await expect(page.getByText("W".repeat(80), { exact: true })).toBeVisible();
  await layout(page, "ru dashboard");
  await axe(page, "ru dashboard");
  await page.setViewportSize({ width: 320, height: 640 });
  await page.getByRole("button", { name: "Добавить растение" }).first().focus();
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "Добавить вручную" }).click();
  await layout(page, "add editor");
  await axe(page, "add editor");
  await page.locator("#name").focus();
  await page.keyboard.press("Tab");
  await expect(page.locator("[role=dialog] :focus")).toHaveCount(1);
  page.once("dialog", async (dialog) => dialog.accept());
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.goto("/en/dashboard");
  await page.getByRole("button", { name: "Switch to Latte" }).click();
  await expect(page.locator("article").first()).toBeVisible();
  await layout(page, "dashboard");
  await axe(page, "dashboard");
  await page.goto("/en/wiki");
  await layout(page, "wiki");
  await axe(page, "wiki");
  await page.goto("/en/wiki/" + ids[0]);
  await snap("article");
  await axe(page, "article");
  await page.goto("/ru/wiki/" + ids[0] + "/edit");
  await layout(page, "editor");
  await axe(page, "editor");
  for (const id of ids)
    await context.request.delete("/api/v1/plants/" + id, {
      headers: { ...headers, "X-Plant-Version": "1" },
    });
  expect(errors).toEqual([]);
});
