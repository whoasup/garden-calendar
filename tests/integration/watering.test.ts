import { test, expect } from "vitest";
import { pool, calendar } from "../../apps/api/core";
import { application } from "../../apps/api/main";
import { provision } from "../../apps/api/auth";
import request from "supertest";
import { randomUUID } from "node:crypto";
test("W01 W02 W03 concurrency, stale days and corrections", async () => {
  if (!process.env.DATABASE_URL?.endsWith("/garden_test"))
    throw Error("Test database required");
  const db = pool(),
    app = await application(db),
    req = request(app.getHttpServer());
  try {
    const login = "owner",
      password = randomUUID(),
      headers = { Origin: process.env.APP_ORIGIN!, "X-Plant-Request": "1" };
    await provision(
      db,
      login,
      password,
      !!(await db.query("select 1 from owner")).rowCount,
    );
    const cookie = (
      await req
        .post("/api/v1/auth/login")
        .set(headers)
        .send({ login, password })
        .expect(200)
    ).headers["set-cookie"][0].split(";")[0];
    const h = { ...headers, Cookie: cookie };
    const { body: p } = await req
      .post("/api/v1/plants")
      .set(h)
      .send({
        name: "History test",
        icon: "sprout",
        description: "",
        intervalDays: 4,
        lastWateredOn: "2020-10-01",
      })
      .expect(201);
    const route = "/api/v1/plants/" + p.id + "/waterings";
    const version = (v: number) => ({ ...h, "X-Plant-Version": String(v) });
    const initial = (await req.get(route).set(h).expect(200)).body.items[0];
    await req
      .delete(route + "/" + initial.id)
      .set(version(1))
      .expect(409);
    await req
      .patch(route + "/" + initial.id)
      .set(version(1))
      .send({ wateredOn: "2020-10-02" })
      .expect(200);
    await req
      .post(route)
      .set(version(2))
      .send({ mode: "manual", wateredOn: "2020-10-03" })
      .expect(200);
    await req
      .post(route)
      .set(version(3))
      .send({ mode: "today", wateredOn: "2020-10-03" })
      .expect(409);
    const log = () =>
      req
        .post(route)
        .set(version(3))
        .send({ mode: "today", wateredOn: calendar().today })
        .expect(200);
    const results = await Promise.all([log(), log()]);
    expect(results.filter((r) => r.body.created)).toHaveLength(1);
    expect(results.map((r) => r.body.plant.version)).toEqual([4, 4]);
    const latest = route + "/" + results[0].body.event.id;
    await req.delete(latest).set(version(3)).expect(409);
    await req
      .patch(latest)
      .set(version(4))
      .send({ wateredOn: "2020-10-02" })
      .expect(400);
    const undo = await req.delete(latest).set(version(4)).expect(200);
    expect(undo.body.lastWateredOn).toBe("2020-10-03");
    await req
      .delete("/api/v1/plants/" + p.id)
      .set(version(5))
      .expect(204);
  } finally {
    await app.close();
    await db.end();
  }
});
