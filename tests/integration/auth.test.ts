import { test, expect } from "vitest";
import request from "supertest";
import { pool } from "../../apps/api/core";
import { application } from "../../apps/api/main";
import { provision } from "../../apps/api/auth";
import { randomUUID } from "node:crypto";
test("A01–A03 isolated sessions, origin, rotation and throttling", async () => {
  if (!process.env.DATABASE_URL?.endsWith("/garden_test"))
    throw Error("Test database required");
  const db = pool(),
    app = await application(db),
    req = request(app.getHttpServer());
  const login = "owner",
    password = randomUUID(),
    headers = { Origin: process.env.APP_ORIGIN!, "X-Plant-Request": "1" };
  await db.query("DELETE FROM sessions");
  await provision(
    db,
    login,
    password,
    !!(await db.query("select 1 from owner")).rowCount,
  );
  await provision(db, login, randomUUID(), false);
  await expect(provision(db, "other", password, false)).rejects.toThrow();
  const post = (p = password) =>
    req.post("/api/v1/auth/login").set(headers).send({ login, password: p });
  await post().set("Origin", "https://invalid.example").expect(403);
  const a = (await post().expect(200)).headers["set-cookie"][0].split(";")[0];
  const b = (await post().expect(200)).headers["set-cookie"][0].split(";")[0];
  const read = (token: string) =>
    req.get("/api/v1/auth/session").set("Cookie", token);
  await req
    .post("/api/v1/auth/logout")
    .set(headers)
    .set("Cookie", a)
    .expect(204);
  await read(a).expect(401);
  await read(b).expect(200);
  const expiring = (await post().expect(200)).headers["set-cookie"][0].split(
    ";",
  )[0];
  await db.query(
    "UPDATE sessions SET created_at=now()-interval '2 days',expires_at=now()-interval '1 day'",
  );
  await read(expiring).expect(401);
  const rotated = (await post().expect(200)).headers["set-cookie"][0].split(
    ";",
  )[0];
  await provision(db, login, randomUUID(), true);
  await read(rotated).expect(401);
  await read(b).expect(401);
  for (let i = 0; i < 5; i++) await post().expect(401);
  await post().expect(429);
  await app.close();
  await db.end();
});
