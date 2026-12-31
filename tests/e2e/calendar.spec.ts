import { test, expect } from "@playwright/test";
test("D01 D02 midnight refresh, retry, empty filter and query preservation", async ({
  page,
  context,
}) => {
  const h = { Origin: process.env.APP_ORIGIN!, "X-Plant-Request": "1" };
  await context.request.post("/api/v1/auth/login", {
    headers: h,
    data: { login: "owner", password: process.env.TEST_PASS },
  });
  const fixture = {
    id: "1689462c-f6b0-4a1c-9192-d5bafa6b7aa6",
    name: "Midnight",
    description: "",
    icon: "leaf",
    speciesKey: null,
    intervalDays: 7,
    lastWateredOn: "2026-03-10",
    nextDueOn: "2026-03-17",
    version: 1,
  };
  let requests = 0;
  await page.route(/\/api\/v1\/plants\?/, async (route) => {
    requests++;
    if (requests === 1) return route.abort();
    const due = requests === 2;
    const url = new URL(route.request().url());
    const visible = url.searchParams.get("status") !== "upcoming";
    await route.fulfill({
      json: {
        today: due ? "2026-03-17" : "2026-03-18",
        serverNow: due ? "2026-03-17T20:59:58Z" : "2026-03-17T21:00:00Z",
        timeZone: "Europe/Moscow",
        nextMidnight: due ? "2026-03-17T21:00:00Z" : "2026-03-18T21:00:00Z",
        items: visible
          ? [
              {
                ...fixture,
                status: due ? "today" : "overdue",
                deltaDays: due ? 0 : -1,
              },
            ]
          : [],
        counts: {
          all: 1,
          today: due ? 1 : 0,
          overdue: due ? 0 : 1,
          upcoming: 0,
        },
      },
    });
  });
  await page.goto("/en/dashboard?q=mid");
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.locator("article")).toContainText("Water today");
  await expect(page.locator("article")).toContainText("Overdue by 1 day");
  await page.getByRole("button", { name: "Change language" }).click();
  await expect(page.locator("article")).toContainText("Просрочено на 1 день");
  await expect(page.locator(".dateline")).toContainText("18 мар");
  await page.getByRole("button", { name: "Сменить язык" }).click();
  await expect(page.locator(".dateline")).toContainText("Mar 18");
  await page.getByRole("button", { name: /Later/ }).click();
  await expect(page.getByText("No plants match this filter")).toBeVisible();
  await page.getByRole("button", { name: "Change language" }).click();
  await expect(page).toHaveURL(/ru\/dashboard\?q=mid&status=upcoming/);
  await expect(page.getByText("По этому фильтру растений нет")).toBeVisible();
});
