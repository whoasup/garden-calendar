import { test, expect } from "vitest";
import { pool } from "../../apps/api/core";
import { application } from "../../apps/api/main";
import { provision } from "../../apps/api/auth";
import request from "supertest";
import { randomUUID } from "node:crypto";
test("P01–P04 transactional creation and safe edits", async () => {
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
    const route = "/api/v1/plants";
    const fields = {
      name: "Window Ficus",
      description: "<i>Literal</i>",
      icon: "leaf",
      intervalDays: 7,
    };
    await req.post(route).set(h).send(fields).expect(400);
    await req
      .post(route)
      .set(h)
      .send({ ...fields, lastWateredOn: "2099-03-10" })
      .expect(400);
    const make = () =>
      req
        .post(route)
        .set(h)
        .send({ ...fields, lastWateredOn: "2020-03-10" })
        .expect(201);
    await db.query(
      "ALTER TABLE waterings ADD CONSTRAINT reject_fixture CHECK (watered_on <> DATE '2020-03-10') NOT VALID",
    );
    try {
      await req
        .post(route)
        .set(h)
        .send({
          ...fields,
          name: "Rollback probe",
          lastWateredOn: "2020-03-10",
        })
        .expect(500);
      expect(
        (await db.query("SELECT 1 FROM plants WHERE name='Rollback probe'"))
          .rowCount,
      ).toBe(0);
    } finally {
      await db.query("ALTER TABLE waterings DROP CONSTRAINT reject_fixture");
    }
    const a = (await make()).body,
      b = (await make()).body;
    expect(a.id).not.toBe(b.id);
    const item = route + "/" + a.id;
    const edit = () =>
      req
        .patch(item)
        .set(h)
        .set("X-Plant-Version", "1")
        .send({ ...fields, intervalDays: 5 });
    expect((await edit().expect(200)).body.nextDueOn).toBe("2020-03-15");
    await edit().expect(409);
    expect(
      (await req.get(route).query({ q: " ICUS " }).set(h)).body.items.length,
    ).toBeGreaterThanOrEqual(2);
    await req.delete(item).set(h).set("X-Plant-Version", "2").expect(204);
    await req.get(item).set(h).expect(404);
    await req
      .get(route + "/" + b.id)
      .set(h)
      .expect(200);
    await req
      .delete(route + "/" + b.id)
      .set(h)
      .set("X-Plant-Version", "1")
      .expect(204);
  } finally {
    await app.close();
    await db.end();
  }
});
