import { randomBytes, randomUUID } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { Pool } from "pg";
import request from "supertest";
import { expect, test, vi } from "vitest";
import { URI } from "otpauth";
import { application } from "../../apps/api/main";
import { provision } from "../../apps/api/auth";
import { deviceList, backupCodes } from "../../packages/contracts";

async function fixture() {
  if (!process.env.DATABASE_URL?.endsWith("/garden_test"))
    throw Error("Disposable test database required");
  vi.stubEnv("TOTP_KEY_FILE", undefined);
  vi.stubEnv("TOTP_KEY", randomBytes(32).toString("hex"));
  const schema = "auth_" + randomBytes(8).toString("hex");
  const db = new Pool({
    connectionString: process.env.DATABASE_URL,
    options: "-c search_path=" + schema,
  });
  const app = await application(db),
    api = request(app.getHttpServer());
  const password = randomUUID();
  await db.query("CREATE SCHEMA " + schema);
  for (const file of readdirSync("apps/api/db")
    .filter((x) => x.endsWith(".sql"))
    .sort())
    await db.query(readFileSync("apps/api/db/" + file, "utf8"));
  await provision(db, "alice", password, false);
  const headers = { Origin: process.env.APP_ORIGIN!, "X-Plant-Request": "1" };
  const login = (code?: string, remember = false, user = "alice") =>
    api
      .post("/api/v1/auth/login")
      .set(headers)
      .set("User-Agent", "Mozilla/5.0 (X11; Linux x86_64) Chrome/120.0")
      .send({ login: user, password, code, remember });
  const cookie = async (user = "alice", remember = false) =>
    (await login(undefined, remember, user).expect(200)).headers[
      "set-cookie"
    ][0].split(";")[0];
  const devices = (session: string) =>
    api.get("/api/v1/auth/devices").set("Cookie", session);
  const revoke = (session: string, id = "") =>
    api
      .delete("/api/v1/auth/devices" + (id ? "/" + id : ""))
      .set({ ...headers, Cookie: session });
  const close = async () => {
    await app.close();
    await db.query("DROP SCHEMA " + schema + " CASCADE");
    await db.end();
    vi.unstubAllEnvs();
  };
  return { db, api, login, cookie, devices, revoke, close, password, headers };
}
test("ID09.2 ID14.3 device metadata, expiry and scoped revocation", async () => {
  const f = await fixture();
  try {
    const a = await f.cookie(),
      b = await f.cookie("alice", true);
    const { devices } = deviceList.parse((await f.devices(a).expect(200)).body);
    expect(devices).toHaveLength(2);
    const other = devices.find((d) => !d.current)!;
    for (const device of devices) {
      expect(device.agent).toContain("Chrome");
      expect(
        Date.parse(device.expiresAt) - Date.parse(device.createdAt),
      ).toBeCloseTo((device.current ? 1 : 30) * 86400000, -4);
    }
    await f.api
      .post("/api/v1/admin/create")
      .set({ ...f.headers, Cookie: a })
      .send({ login: "bob", password: f.password })
      .expect(200);
    const bob = await f.cookie("bob");
    await f.revoke(bob, other.id).expect(404);
    await f.devices(b).expect(200);
    await f.revoke(a, other.id).expect(204);
    await f.devices(b).expect(401);
    await f.devices(a).expect(200);
    await f.revoke(a).expect(204);
    await f.devices(a).expect(401);
    await f.devices(bob).expect(200);
  } finally {
    await f.close();
  }
}, 20000);
test("ID09.1 ID09.3 ID14.1 ID14.2 optional enrollment and serialized use", async () => {
  const f = await fixture();
  try {
    const a = await f.cookie(),
      b = await f.cookie();
    const factor = (action: string, code?: string, password = f.password) =>
      f.api
        .post("/api/v1/auth/factor")
        .set({ ...f.headers, Cookie: a })
        .send({ action, password, code });
    await factor("start", undefined, "wrong").expect(403);
    const { body } = await factor("start").expect(200);
    const otp = URI.parse(body.uri).generate();
    await factor("confirm", "bad").expect(403);
    const { codes } = backupCodes.parse((await factor("confirm", otp)).body);
    expect(new Set(codes).size).toBe(10);
    await f.devices(b).expect(401);
    expect((await f.login().expect(403)).body.code).toBe("FACTOR_REQUIRED");
    await f.login(otp).expect(401);
    const results = await Promise.all([f.login(codes[0]), f.login(codes[0])]);
    expect(results.map((x) => x.status).sort()).toEqual([200, 401]);
    const rotated = backupCodes.parse((await factor("rotate", codes[1])).body);
    await f.login(codes[2]).expect(401);
    await f.login(rotated.codes[0]).expect(200);
    await factor("disable", rotated.codes[1], "wrong").expect(403);
    await factor("disable", rotated.codes[1]).expect(200);
    await f.login().expect(200);
  } finally {
    await f.close();
  }
}, 20000);

test("ID10.1 ID10.3 operator recovery is single use and preserves enrolled factors", async () => {
  const f = await fixture();
  try {
    const { issueReset, resetFactor } = await import("../../apps/api/recovery");
    const a = await f.cookie();
    const factor = (action: string, code?: string) =>
      f.api
        .post("/api/v1/auth/factor")
        .set({ ...f.headers, Cookie: a })
        .send({ action, password: f.password, code });
    const { body } = await factor("start").expect(200);
    const { codes } = backupCodes.parse(
      (await factor("confirm", URI.parse(body.uri).generate())).body,
    );
    const password = randomUUID();
    const redeem = (token: string) =>
      f.api.post("/api/v1/auth/reset").set(f.headers).send({ token, password });
    const expired = await issueReset(f.db, "alice");
    await f.db.query(
      "UPDATE password_resets SET expires_at=now()-interval '1 minute'",
    );
    await redeem(expired).expect(403);
    const token = await issueReset(f.db, "alice");
    const raced = await Promise.all([redeem(token), redeem(token)]);
    expect(raced.map((x) => x.status).sort()).toEqual([200, 403]);
    await f.devices(a).expect(401);
    await f.login().expect(401);
    const login = (code?: string) =>
      f.api
        .post("/api/v1/auth/login")
        .set(f.headers)
        .send({ login: "alice", password, code });
    await login().expect(403);
    await login(codes[0]).expect(200);
    await resetFactor(f.db, "alice");
    expect((await f.db.query("SELECT * FROM sessions")).rowCount).toBe(0);
    await login().expect(200);
    expect(
      (
        await f.db.query(
          "SELECT 1 FROM account_audit WHERE action='operator.factor-reset'",
        )
      ).rowCount,
    ).toBe(1);
  } finally {
    await f.close();
  }
}, 20000);

test("ID14 pending enrollment is encrypted, session-bound and time-limited", async () => {
  const f = await fixture();
  try {
    const a = await f.cookie(),
      b = await f.cookie();
    const submit = (cookie: string, code?: string) =>
      f.api
        .post("/api/v1/auth/factor")
        .set({ ...f.headers, Cookie: cookie })
        .send({
          action: code ? "confirm" : "start",
          password: f.password,
          code,
        });
    const { body } = await submit(a).expect(200);
    const blob = (
      await f.db.query("SELECT encrypted_seed FROM account_factors")
    ).rows[0].encrypted_seed;
    expect(blob.includes(Buffer.from(body.secret))).toBe(false);
    const code = URI.parse(body.uri).generate();
    await submit(b, code).expect(403);
    await f.db.query(
      "UPDATE account_factors SET pending_until=now()-interval '1 minute'",
    );
    await submit(a, code).expect(403);
    await f.login().expect(200);
  } finally {
    await f.close();
  }
}, 20000);

test("ID11.1 private by default, exact local search and field-level preview", async () => {
  const f = await fixture();
  try {
    const a = await f.cookie();
    await f.api
      .post("/api/v1/admin/create")
      .set({ ...f.headers, Cookie: a })
      .send({ login: "bob", password: f.password })
      .expect(200);
    const b = await f.cookie("bob");
    const route = "/api/v1/profile";
    const read = (Cookie: string) => f.api.get(route).set({ Cookie });
    const find = (login = "alice") =>
      f.api
        .post(route + "/search")
        .set({ ...f.headers, Cookie: b })
        .send({ login });
    const save = (data: object) =>
      f.api
        .patch(route)
        .set({ ...f.headers, Cookie: a })
        .send(data);
    const { body } = await read(a).expect(200);
    expect(body.settings.discoverable).toBe(false);
    await find().expect(404);
    const settings = {
      ...body.settings,
      displayName: "Alice",
      bio: "Private",
      discoverable: true,
      showName: true,
      showBio: false,
    };
    await save({ ...settings, login: "bob" }).expect(400);
    await save(settings).expect(200);
    expect((await find()).body).toEqual({
      login: "alice",
      displayName: "Alice",
    });
    expect((await read(b)).body.settings.discoverable).toBe(false);
    await find("ali").expect(404);
    await save({ ...settings, showJoined: true }).expect(200);
    expect((await find()).body.joined).toMatch(/T00:00:00\.000Z$/);
    await save({ ...settings, discoverable: false }).expect(200);
    await find().expect(404);
  } finally {
    await f.close();
  }
}, 20000);

test("ID11.2 two sessions share preferences without moving garden midnight", async () => {
  const f = await fixture();
  try {
    const a = await f.cookie(),
      b = await f.cookie();
    const path = "/api/v1/preferences";
    const get = (Cookie: string, url = path) => f.api.get(url).set({ Cookie });
    const patch = (data: object) =>
      f.api
        .patch(path)
        .set({ ...f.headers, Cookie: a })
        .send(data);
    const before = (await get(b, "/api/v1/auth/session")).body;
    const values = {
      locale: "ru",
      theme: "mocha",
      timeZone: "Pacific/Honolulu",
      dateFormat: "iso",
      hourCycle: "h12",
      weekStart: "sun",
    };
    await patch(values).expect(200);
    expect((await get(b)).body).toEqual(values);
    await f.api
      .post("/api/v1/admin/create")
      .set({ ...f.headers, Cookie: a })
      .send({ login: "bob", password: f.password })
      .expect(200);
    const outsider = await f.cookie("bob");
    expect((await get(outsider)).body).toEqual({});
    await patch({ login: "bob", theme: "system" }).expect(400);
    await patch({ timeZone: "Mars/Test" }).expect(400);
    await patch({ theme: "system" }).expect(200);
    expect((await get(b)).body).toEqual({ ...values, theme: "system" });
    const after = (await get(b, "/api/v1/auth/session")).body;
    expect(after.timeZone).toBe(before.timeZone);
    expect(after.today).toBe(before.today);
  } finally {
    await f.close();
  }
});

test("ID12.1 administration is scoped, audited and preserves a last administrator", async () => {
  const f = await fixture();
  try {
    const a = await f.cookie();
    const post = (Cookie: string, path: string, body: object) =>
      f.api
        .post("/api/v1/admin/" + path)
        .set({ ...f.headers, Cookie })
        .send(body);
    const list = (Cookie: string) =>
      f.api.get("/api/v1/admin/accounts").set({ Cookie });
    await post(a, "create", { login: "bob", password: f.password }).expect(200);
    const b = await f.cookie("bob");
    await list(b).expect(403);
    await post(b, "accounts", { login: "bob", action: "grant" }).expect(403);
    const invite = (await post(a, "invites", {}).expect(200)).body;
    const summary = (await list(a).expect(200)).body;
    expect(summary.invites).toHaveLength(1);
    expect(Object.keys(summary.accounts[0]).sort()).toEqual([
      "admin",
      "login",
      "state",
    ]);
    expect(JSON.stringify(summary)).not.toContain(invite.token);
    await post(a, "invites", { id: summary.invites[0].id }).expect(200);
    await f.api
      .post("/api/v1/register")
      .set(f.headers)
      .send({ login: "bad", token: invite.token, password: f.password })
      .expect(403);
    await post(a, "policy", { mode: "approval" }).expect(200);
    expect((await list(a)).body.mode).toBe("approval");
    await f.api
      .post("/api/v1/register")
      .set(f.headers)
      .send({ login: "daria", password: f.password })
      .expect(200, { status: "pending" });
    await post(a, "accounts", { login: "daria", action: "reject" }).expect(200);
    const reviewed = (await list(a)).body;
    expect(
      reviewed.accounts.map((r: { login: string }) => r.login),
    ).not.toContain("daria");
    expect(reviewed.audit[0]).toMatchObject({
      actor: "alice",
      target: null,
      action: "reject",
    });
    expect(JSON.stringify(reviewed)).not.toContain(f.password);
    expect(JSON.stringify(reviewed)).not.toContain(a.split("=")[1]);
    await post(a, "accounts", { action: "terminate", login: "bob" }).expect(
      200,
    );
    await list(b).expect(401);
    await post(a, "accounts", { action: "grant", login: "bob" }).expect(200);
    const c = await f.cookie("bob");
    const race = await Promise.all([
      post(a, "accounts", { action: "revoke", login: "alice" }),
      post(c, "accounts", { action: "block", login: "bob" }),
    ]);
    expect(race.map((r) => r.status).sort()).toEqual([200, 409]);
    expect(
      (await f.db.query("SELECT id FROM owner WHERE state='active' AND admin"))
        .rowCount,
    ).toBe(1);
    expect(
      (
        await f.db.query(
          "SELECT * FROM account_audit WHERE action IN ('block','revoke')",
        )
      ).rowCount,
    ).toBe(1);
    await f.db.query("UPDATE sessions SET created_at=now()-interval '1 hour'");
    const remaining = (
      await f.db.query("SELECT login FROM owner WHERE admin AND state='active'")
    ).rows[0].login;
    await post(remaining === "alice" ? a : c, "policy", {
      mode: "open",
    }).expect(403);
  } finally {
    await f.close();
  }
}, 20000);

test("ID15 last slot preserves the losing invitation and existing garden zones", async () => {
  const f = await fixture();
  try {
    const a = await f.cookie();
    const post = (path: string, data: object, Cookie = a) =>
      f.api
        .post("/api/v1/admin/" + path)
        .set({ ...f.headers, Cookie })
        .send(data);
    const settings = {
      name: "Orchard",
      timeZone: "Asia/Tokyo",
      accountLimit: 2,
    };
    await post("settings", settings).expect(200);
    const invite = async () =>
      (await post("invites", {}).expect(200)).body.token;
    const tokens = [await invite(), await invite()];
    const register = (i: number) =>
      f.api
        .post("/api/v1/register")
        .set(f.headers)
        .send({
          login: ["rose", "iris"][i],
          password: f.password,
          token: tokens[i],
        });
    const results = await Promise.all([register(0), register(1)]);
    expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
    const lost = results.findIndex((r) => r.status === 409);
    expect(results[lost].body.code).toBe("ACCOUNT_LIMIT");
    expect(
      (await f.db.query("SELECT zone FROM gardens ORDER BY zone")).rows,
    ).toEqual([{ zone: "Asia/Tokyo" }, { zone: "Europe/Moscow" }]);
    await post("create", { login: "third", password: f.password }).expect(409);
    await post("settings", { ...settings, accountLimit: 1 }).expect(409);
    await post(
      "settings",
      settings,
      await f.cookie(lost === 0 ? "iris" : "rose"),
    ).expect(403);
    await post("settings", { ...settings, accountLimit: null }).expect(200);
    await register(lost).expect(200);
    expect(
      (await f.db.query("SELECT 1 FROM account_audit WHERE action='settings'"))
        .rowCount,
    ).toBe(2);
  } finally {
    await f.close();
  }
}, 20000);

test("ID12.2 diagnostics are private and SMTP verification never exposes secrets", async () => {
  const f = await fixture();
  try {
    vi.stubEnv("SMTP_CONFIG_FILE", undefined);
    const a = await f.cookie();
    const post = (Cookie: string, body: object = {}) =>
      f.api
        .post("/api/v1/admin/smtp/verify")
        .set({ ...f.headers, Cookie })
        .send(body);
    const read = (Cookie: string) =>
      f.api.get("/api/v1/admin/diagnostics").set({ Cookie });
    await f.api
      .post("/api/v1/admin/create")
      .set({ ...f.headers, Cookie: a })
      .send({ login: "bob", password: f.password })
      .expect(200);
    const b = await f.cookie("bob");
    await read(b).expect(403);
    await post(b).expect(403);
    const { body } = await read(a).expect(200);
    expect(body).toMatchObject({
      smtp: "disabled",
      active: 2,
      blocked: 0,
      pending: 0,
    });
    expect(body.databaseBytes).toBeGreaterThan(0);
    expect(body.rssBytes).toBeGreaterThan(0);
    expect(body.storage.total).toBeGreaterThan(0);
    expect(body.storage.available).toBeLessThanOrEqual(body.storage.total);
    expect(JSON.stringify(body)).not.toContain("alice");
    await post(a).expect(200, { status: "disabled" });
    await post(a, { host: "invalid.example" }).expect(400);
    vi.stubEnv("SMTP_CONFIG_FILE", "/missing/" + f.password);
    await post(a).expect(200, { status: "invalid" });
    expect((await read(a)).body.smtp).toBe("invalid");
    await f.db.query("UPDATE sessions SET created_at=now()-interval '1 hour'");
    await post(a).expect(403);
  } finally {
    vi.unstubAllEnvs();
    await f.close();
  }
}, 20000);

test("ID13.1 ID06.2 private snapshot survives lost acknowledgement", async () => {
  const f = await fixture();
  try {
    const a = await f.cookie();
    await f.api
      .post("/api/v1/admin/create")
      .set({ ...f.headers, Cookie: a })
      .send({ login: "bob", password: f.password })
      .expect(200);
    const b = await f.cookie("bob");
    const requestExport = () =>
      f.api
        .post("/api/v1/exports")
        .set({ ...f.headers, Cookie: a })
        .send({})
        .expect(202);
    const {
      body: { id },
    } = await requestExport();
    expect((await requestExport()).body.id).toBe(id);
    const read = (cookie: string, format = "json") =>
      f.api.get("/api/v1/exports/" + id + "/" + format).set("Cookie", cookie);
    await read(a).expect(404);
    await f.db.query(
      `INSERT INTO plants(garden_id,name,interval_days) SELECT garden_id,CASE login WHEN 'alice' THEN '=A,"test"' ELSE 'foreign' END,3 FROM memberships JOIN owner ON owner.id=account_id`,
    );
    await f.db.query(
      "INSERT INTO waterings(plant_id,watered_on) SELECT id,'2025-02-01' FROM plants",
    );
    const { buildExport } = await import("../../apps/api/exports");
    const { openQueue } = await import("../../apps/api/postgres-queue");
    const { relay } = await import("../../apps/api/jobs");
    const schema = "worker" + randomBytes(8).toString("hex");
    let queue = await openQueue(process.env.DATABASE_URL!, schema);
    try {
      await relay(f.db, queue);
      await queue.consume(async (resource) => {
        await buildExport(f.db, resource);
        throw Error("lost ack");
      });
      await vi.waitFor(
        async () => expect((await queue.read(id))?.state).toBe("retry"),
        { timeout: 15000, interval: 150 },
      );
      await queue.close();
      const first = (await read(a).expect(200)).body;
      expect(first.version).toBe(1);
      expect(first.plants).toHaveLength(1);
      expect(first.waterings).toHaveLength(1);
      expect(first.profile.login).toBe("alice");
      expect(JSON.stringify(first)).not.toMatch(
        /foreign|password|token|hash|bob/,
      );
      await read(b).expect(404);
      await read(b, "csv").expect(404);
      expect((await read(a, "csv").expect(200)).text).toContain(
        `"'=A,""test"""`,
      );
      await f.db.query("UPDATE plants SET name='changed'");
      queue = await openQueue(process.env.DATABASE_URL!, schema);
      await queue.consume((resource) => buildExport(f.db, resource));
      await vi.waitFor(
        async () => expect((await queue.read(id))?.state).toBe("completed"),
        { timeout: 25000, interval: 200 },
      );
      expect((await read(a).expect(200)).body).toEqual(first);
      await f.db.query(
        "UPDATE personal_exports SET expires_at=now()-interval '1 second'",
      );
      await read(a).expect(404);
      const { body: replacement } = await requestExport();
      await f.db.query("UPDATE owner SET state='blocked' WHERE login='alice'");
      await buildExport(f.db, replacement.id);
      expect(
        (
          await f.db.query("SELECT payload FROM personal_exports WHERE id=$1", [
            replacement.id,
          ])
        ).rows[0].payload,
      ).toBeNull();
      await read(a).expect(401);
    } finally {
      await queue.close();
      await f.db.query("DROP SCHEMA IF EXISTS " + schema + " CASCADE");
    }
  } finally {
    await f.close();
  }
}, 60000);
