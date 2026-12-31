import { test, expect } from "vitest";
import request from "supertest";
import { application } from "../../apps/api/main";
import { pool } from "../../apps/api/core";
test("F01 F02 readiness requires PostgreSQL", async () => {
  const db = pool(),
    app = await application(db);
  const req = request(app.getHttpServer());
  await req.get("/api/v1/health/live").expect(200);
  expect((await req.get("/api/v1/health/ready")).status).toBe(200);
  await db.end();
  await req.get("/api/v1/health/ready").expect(503);
  await app.close();
});
test("F02 request correlation IDs do not reflect user input", async () => {
  const db = pool(),
    app = await application(db);
  try {
    const req = request(app.getHttpServer());
    const a = await req
      .get("/api/v1/health/live?private=marker")
      .set("X-Request-Id", "unsafe")
      .expect(200);
    const b = await req.get("/api/v1/plants").expect(401);
    expect(a.headers["x-request-id"]).toMatch(/^[a-f0-9-]{36}$/);
    expect(b.headers["x-request-id"]).toBeTruthy();
    expect(a.headers["x-request-id"]).not.toBe(b.headers["x-request-id"]);
  } finally {
    await app.close();
    await db.end();
  }
});
