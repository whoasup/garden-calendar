import { chromium, expect } from "@playwright/test";
import assert from "node:assert/strict";
const baseURL = process.env.APP_ORIGIN;
assert.match(baseURL, /^https:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/);
assert.ok(process.env.TEST_PASS);
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
});
try {
  const page = await browser.newPage({ baseURL, ignoreHTTPSErrors: true });
  // Chromium can observe Docker recreating bridge interfaces during startup.
  // Only repeat a guest GET on that exact transport error.
  async function visit(path) {
    for (let attempt = 1; ; attempt++) {
      try {
        await page.goto(path);
        break;
      } catch (error) {
        if (attempt >= 3 || !String(error).includes("net::ERR_NETWORK_CHANGED"))
          throw error;
        console.warn(
          "Docker network changed during guest navigation. Retrying.",
        );
        await new Promise((resolve) => setTimeout(resolve, 1000 * attempt));
      }
    }
  }
  await visit("/");
  await expect(page).toHaveURL(baseURL + "/en");
  await expect(page.locator("link[rel=canonical]")).toHaveAttribute(
    "href",
    baseURL + "/en",
  );
  await visit("/ru");
  await expect(page.locator("html")).toHaveAttribute("lang", "ru");
  await visit("/en/login");
  await page.locator("#login").fill("owner");
  await page.locator("#password").fill(process.env.TEST_PASS);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(baseURL + "/en/dashboard");
  const ctx = page.context();
  const cookie = (await ctx.cookies()).find(
    (c) => c.name === "__Host-plant_session",
  );
  assert.ok(cookie?.secure && cookie.httpOnly && cookie.sameSite === "Lax");
  const headers = { Origin: baseURL, "X-Plant-Request": "1" };
  const fields = {
    name: "TLS fixture",
    description: "Kitchen",
    intervalDays: 4,
    icon: "sprout",
  };
  let id;
  if (!process.env.RECOVERY_CHECK) {
    const result = await ctx.request.post("/api/v1/plants", {
      headers,
      data: { ...fields, lastWateredOn: "2021-10-20" },
    });
    assert.equal(result.status(), 201);
    id = (await result.json()).id;
    assert.equal(
      (
        await ctx.request.patch("/api/v1/plants/" + id, {
          headers: { ...headers, "X-Plant-Version": "1" },
          data: { ...fields, careNotes: "Private care note" },
        })
      ).status(),
      200,
    );
  } else {
    const plants = (await (await ctx.request.get("/api/v1/plants")).json())
      .items;
    assert.equal(plants.length, 1);
    assert.equal(plants[0].lastWateredOn, "2021-10-20");
    assert.equal(plants[0].description, "Kitchen");
    assert.equal(plants[0].intervalDays, 4);
    id = plants[0].id;
  }
  for (const lang of ["ru", "en"]) {
    const r = await ctx.request.get("/" + lang + "/wiki/" + id);
    assert.equal(r.status(), 200);
    assert.match(r.headers()["cache-control"], /no-store/);
    const doc = await r.text();
    assert.ok(
      doc.includes("Private care note") &&
        !doc.includes(cookie.value) &&
        !doc.includes(":3001"),
    );
  }
  console.log(
    "HTTPS, localized metadata, secure login, private SSR and collection verified",
  );
} finally {
  await browser.close();
}
