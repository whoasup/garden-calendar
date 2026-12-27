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
