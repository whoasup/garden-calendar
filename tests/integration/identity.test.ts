import { test, expect } from "vitest";
import { Pool } from "pg";
import { randomBytes, createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import request from "supertest";
import { scoped } from "../../apps/api/core";
import { application } from "../../apps/api/main";

test("ID01.1 ID01.2 ID02.1 ID03.1 ID04.1 ID05.1 ID07.1 isolated gardens and concurrent setup", async () => {
  if (!process.env.DATABASE_URL?.endsWith("/garden_test"))
    throw Error("test only");
  const schema = "suite_" + randomBytes(8).toString("hex");
  const db = new Pool({
    connectionString: process.env.DATABASE_URL,
    options: "-c search_path=" + schema,
  });
  const app = await application(db),
    api = request(app.getHttpServer());
  const token = randomBytes(32).toString("hex"),
    password = randomBytes(20).toString("hex");
  const post = (path: string) =>
    api
      .post("/api/v1/" + path)
      .set({ Origin: process.env.APP_ORIGIN!, "X-Plant-Request": "1" });
  try {
    await db.query("CREATE SCHEMA " + schema);
    for (const f of readdirSync("apps/api/db")
      .filter((x) => x.endsWith(".sql"))
      .sort())
      await db.query(readFileSync("apps/api/db/" + f, "utf8"));
    await api.get("/api/v1/admission").expect(200, { mode: "setup" });
    const digest = createHash("sha256").update(token).digest();
    await db.query("INSERT INTO instance(setup_hash) VALUES($1)", [digest]);
    const setup = () =>
      post("setup").send({
        login: "alice",
        password,
        token,
        name: "Garden",
        mode: "invite",
        locale: "ru",
        timeZone: "Europe/Moscow",
      });
    expect(
      (await Promise.all([setup(), setup()])).map((x) => x.status).sort(),
    ).toEqual([200, 403]);
    await api.get("/api/v1/admission").expect(200, { mode: "invite" });
    await setup().expect(403);
    await post("register").send({ login: "bob", password }).expect(403);
    await db.query(
      "INSERT INTO invites(hash,expires_at) VALUES($1,now()+interval '1 hour')",
      [digest],
    );
    const register = () =>
      post("register").send({ login: "bob", password, token });
    expect(
      (await Promise.all([register(), register()])).map((x) => x.status).sort(),
    ).toEqual([200, 403]);
    const login = async (login: string) =>
      (await post("auth/login").send({ login, password }).expect(200)).headers[
        "set-cookie"
      ][0].split(";")[0];
    const a = await login("alice"),
      b = await login("bob");
    await db.query(
      "INSERT INTO invites(hash,expires_at) VALUES($1,now()-interval '1 hour')",
      [digest],
    );
    await post("register")
      .send({ login: "expired", password, token })
      .expect(403);
    expect((await db.query("SELECT * FROM memberships")).rowCount).toBe(2);
    const route = "/api/v1/plants";
    const { body } = await post("plants")
      .set("Cookie", b)
      .send({
        name: "Private",
        description: "",
        icon: "leaf",
        intervalDays: 7,
        lastWateredOn: "2025-01-01",
      })
      .expect(201);
    await api
      .get(route + "/" + body.id)
      .set("Cookie", b)
      .expect(200);
    expect(
      (await api.get(route).set("Cookie", a).expect(200)).body.counts.all,
    ).toBe(0);
    for (const suffix of ["", "/waterings"])
      await api
        .get(route + "/" + body.id + suffix)
        .set("Cookie", a)
        .expect(404);
    await api
      .delete(route + "/" + body.id)
      .set({
        Cookie: a,
        Origin: process.env.APP_ORIGIN!,
        "X-Plant-Request": "1",
        "X-Plant-Version": "1",
      })
      .expect(404);
    const policy = (mode: string) =>
      db.query("UPDATE instance SET mode=$1", [mode]);
    await policy("admin");
    await post("admin/create")
      .set("Cookie", b)
      .send({ login: "eve", password })
      .expect(403);
    await post("admin/create")
      .set("Cookie", a)
      .send({ login: "eve", password })
      .expect(200);
    const eve = await login("eve");
    await post("admin/accounts")
      .set("Cookie", a)
      .send({ login: "eve", action: "block" })
      .expect(200);
    await api.get("/api/v1/auth/session").set("Cookie", eve).expect(401);
    await post("register").send({ login: "denied", password }).expect(403);
    await policy("open");
    await post("register")
      .send({ login: "carol", password })
      .expect(200, { status: "created" });
    await policy("approval");
    await post("register")
      .send({ login: "david", password })
      .expect(200, { status: "pending" });
    await post("auth/login").send({ login: "david", password }).expect(401);
    const decision = (cookie: string, login: string, action: string) =>
      post("admin/accounts").set("Cookie", cookie).send({ login, action });
    await decision(b, "david", "approve").expect(403);
    await decision(a, "david", "approve").expect(200);
    await login("david");
    await decision(a, "david", "approve").expect(409);
    await decision(a, "alice", "block").expect(409);
    await decision(a, "carol", "block").expect(200);
    await post("auth/login").send({ login: "carol", password }).expect(401);
    const single = new Pool({
      max: 1,
      connectionString: process.env.DATABASE_URL,
      options: "-c search_path=" + schema,
    });
    const actor = (await db.query("SELECT id FROM owner WHERE login='bob'"))
      .rows[0].id;
    try {
      await expect(
        scoped(single, actor, async (c) => {
          expect(
            (await c.query("SELECT actor_id() as actor")).rows[0].actor,
          ).toBe(actor);
          await c.query("SELECT id FROM plants FOR UPDATE");
          await c.query("UPDATE plants SET name='rollback'");
          throw Error("rollback fixture");
        }),
      ).rejects.toThrow("rollback fixture");
      expect(
        (await single.query("SELECT actor_id() as actor")).rows[0].actor,
      ).toBeNull();
      expect((await db.query("SELECT name FROM plants")).rows[0].name).toBe(
        "Private",
      );
    } finally {
      await single.end();
    }
    const c = await db.connect();
    try {
      await c.query("BEGIN");
      await c.query("CREATE ROLE " + schema + " NOLOGIN");
      await c.query("GRANT USAGE ON SCHEMA " + schema + " TO " + schema);
      await c.query(
        "GRANT SELECT,UPDATE,DELETE ON ALL TABLES IN SCHEMA " +
          schema +
          " TO " +
          schema,
      );
      await c.query("SET LOCAL ROLE " + schema);
      for (const who of ["bob", "alice", ""]) {
        await c.query(
          "SELECT set_config('garden.actor',coalesce((select id::text from owner where login=$1),''),true)",
          [who],
        );
        if (who !== "bob") {
          expect(
            (await c.query("UPDATE plants SET name='forbidden'")).rowCount,
          ).toBe(0);
          expect((await c.query("DELETE FROM waterings")).rowCount).toBe(0);
        }
        for (const table of ["plants", "waterings"])
          expect((await c.query("SELECT * FROM " + table)).rowCount).toBe(
            who === "bob" ? 1 : 0,
          );
      }
    } finally {
      await c.query("ROLLBACK");
      c.release();
    }
  } finally {
    await db.query("DROP SCHEMA IF EXISTS " + schema + " CASCADE");
    await app.close();
    await db.end();
  }
}, 20000);
