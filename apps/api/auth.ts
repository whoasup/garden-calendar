import { redeemReset } from "./recovery";
import { passwordReset } from "../../packages/contracts";
import { randomBytes, createHash } from "node:crypto";
import { hash, verify, argon2id } from "argon2";
import type { Pool, PoolClient } from "pg";
import { parse } from "cookie";
import type { Request, Response, NextFunction, Express } from "express";
import { z } from "zod";
import { atomic, calendar, config } from "./core";
import {
  credentials,
  preferences,
  profile,
  profileSettings,
  previewProfile,
  username,
  tokenName,
  signup,
  setup,
} from "../../packages/contracts";
import { checkFactor, security } from "./security";
const digest = (token: string) => createHash("sha256").update(token).digest();
export const passwordHash = (password: string) =>
  hash(password, {
    type: argon2id,
    memoryCost: 19456,
    timeCost: 2,
    parallelism: 1,
  });
export class Failure extends Error {
  constructor(
    public status: number,
    public code: string,
  ) {
    super(code);
  }
}
export async function provision(
  db: Pool,
  login: string,
  password: string,
  rotate: boolean,
) {
  username.parse(login);
  z.string().min(15).max(128).parse(password);
  const secret = await passwordHash(password);
  return atomic(db, async (c) => {
    await c.query("LOCK TABLE owner IN EXCLUSIVE MODE");
    const current = (
      await c.query(
        "SELECT id,login FROM owner WHERE admin ORDER BY created_at LIMIT 1",
      )
    ).rows[0];
    if (current && login !== current.login)
      throw Error("Different owner exists");
    if (rotate) {
      if (!current) throw Error("Missing owner");
      await c.query("UPDATE owner SET password_hash=$1 WHERE id=$2", [
        secret,
        current.id,
      ]);
      await c.query("DELETE FROM sessions WHERE owner_id=$1", [current.id]);
      await c.query("DELETE FROM password_resets WHERE account_id=$1", [
        current.id,
      ]);
    } else if (!current) {
      await c.query("INSERT INTO instance(name) VALUES('Garden Calendar')");
      await createAccount(c, login, secret, true, false);
    }
  });
}
export async function createGarden(c: PoolClient, id: string) {
  await c.query(
    "WITH g AS (INSERT INTO gardens(zone) SELECT zone FROM instance RETURNING id) INSERT INTO memberships(account_id,garden_id) SELECT $1,id FROM g",
    [id],
  );
}
export async function createAccount(
  c: PoolClient,
  login: string,
  secret: string,
  admin: boolean,
  pending: boolean,
) {
  // Serialize admissions with policy and capacity changes. Count after acquiring the lock.
  const limit = (await c.query("SELECT account_limit FROM instance FOR UPDATE"))
    .rows[0].account_limit;
  if (
    limit !== null &&
    (await c.query("SELECT count(*) >= $1 AS full FROM owner", [limit])).rows[0]
      .full
  )
    throw new Failure(409, "ACCOUNT_LIMIT");
  const id = (
    await c.query(
      "INSERT INTO owner(login,password_hash,admin,state) VALUES($1,$2,$3,$4) ON CONFLICT DO NOTHING RETURNING id",
      [login, secret, admin, pending ? "pending" : "active"],
    )
  ).rows[0]?.id;
  if (!id) throw new Failure(409, "CONFLICT");
  if (!pending) await createGarden(c, id);
  return id as string;
}
export async function issueToken(db: Pool | PoolClient, initial: boolean) {
  const token = randomBytes(32).toString("hex");
  const r = await db.query(
    initial
      ? "INSERT INTO instance(setup_hash) VALUES($1) ON CONFLICT(singleton) DO UPDATE SET setup_hash=excluded.setup_hash WHERE instance.name IS NULL"
      : "INSERT INTO invites(hash,expires_at) SELECT $1,now()+interval '72 hours' FROM instance WHERE name IS NOT NULL AND mode='invite'",
    [digest(token)],
  );
  if (!r.rowCount) throw Error("Token unavailable");
  return token;
}
export function auth(app: Express, db: Pool) {
  const secure = process.env.NODE_ENV === "production",
    name = tokenName(secure),
    origin = config().APP_ORIGIN;
  const limits = new Map<string, { count: number; until: number }>();
  const opts = { httpOnly: true, sameSite: "lax" as const, secure, path: "/" };
  app.use("/api/v1", async (req, res, next) => {
    res.setHeader("cache-control", "private, no-store");
    if (!["GET", "HEAD"].includes(req.method)) {
      if (req.headers.origin !== origin || req.get("X-Plant-Request") !== "1")
        throw new Failure(403, "FORBIDDEN");
      if (
        ["POST", "PATCH"].includes(req.method) &&
        req.path !== "/auth/logout" &&
        !req.is("application/json")
      )
        throw new Failure(400, "INVALID_INPUT");
    }
    if (
      (req.method === "GET" && req.path === "/admission") ||
      (req.method === "POST" &&
        ["/auth/login", "/auth/reset", "/setup", "/register"].includes(
          req.path,
        ))
    )
      return next();
    const token = parse(req.headers.cookie || "")[name];
    if (!token) throw new Failure(401, "UNAUTHORIZED");
    const session = (
      await db.query(
        "SELECT o.id,o.login,s.expires_at,g.zone FROM sessions s JOIN owner o ON s.owner_id=o.id JOIN memberships m ON m.account_id=o.id JOIN gardens g ON g.id=m.garden_id WHERE o.state='active' AND token_hash=$1 AND expires_at>now()",
        [digest(token)],
      )
    ).rows[0];
    if (!session) throw new Failure(401, "UNAUTHORIZED");
    await db.query(
      "UPDATE sessions SET last_seen=now() WHERE token_hash=$1 AND last_seen<now()-interval '1 minute'",
      [digest(token)],
    );
    res.locals.actor = session.id;
    res.locals.zone = session.zone;
    res.locals.session = {
      login: session.login,
      expiresAt: session.expires_at,
    };
    res.locals.hash = digest(token);
    next();
  });
  app.get("/api/v1/admission", async (_req, res) => {
    const row = (
      await db.query("SELECT mode FROM instance WHERE name IS NOT NULL")
    ).rows[0];
    res.json({ mode: row?.mode ?? "setup" });
  });
  function limit(req: Request, res: Response) {
    const ip = req.path.endsWith("/factor")
      ? "factor:" + res.locals.actor
      : req.ip || "unknown";
    let bucket = limits.get(ip);
    if (!bucket || bucket.until <= Date.now()) {
      if (limits.size >= 5000) limits.delete(limits.keys().next().value!);
      bucket = { count: 0, until: Date.now() + 900000 };
      limits.set(ip, bucket);
    }
    if (bucket.count >= 5) {
      res.setHeader(
        "Retry-After",
        Math.max(1, Math.ceil((bucket.until - Date.now()) / 1000)),
      );
      throw new Failure(429, "RATE_LIMITED");
    }
    bucket.count++;
    return ip;
  }
  app.get("/api/v1/preferences", async (_, res) => {
    const { rows } = await db.query(
      "SELECT preferences FROM owner WHERE id=$1 AND state='active'",
      [res.locals.actor],
    );
    if (!rows.length) throw new Failure(401, "UNAUTHORIZED");
    res.json(preferences.parse(rows[0].preferences));
  });
  app.patch("/api/v1/preferences", async (req, res) => {
    const patch = preferences.parse(req.body);
    const { rows } = await db.query(
      "UPDATE owner SET preferences=preferences || $2::jsonb WHERE id=$1 AND state='active' RETURNING preferences",
      [res.locals.actor, patch],
    );
    if (!rows.length) throw new Failure(401, "UNAUTHORIZED");
    res.json(preferences.parse(rows[0].preferences));
  });
  const fields =
    "login, admin, date_trunc('day', created_at, 'UTC') AS joined, profile_settings AS settings";
  const ownProfile = (row: {
    login: string;
    joined: Date;
    settings: unknown;
  }) => profile.parse({ ...row, joined: row.joined.toISOString() });
  app.get("/api/v1/profile", async (_, res) => {
    const { rows } = await db.query(
      "SELECT " + fields + " FROM owner WHERE id=$1 AND state='active'",
      [res.locals.actor],
    );
    if (!rows.length) throw new Failure(401, "UNAUTHORIZED");
    res.json(ownProfile(rows[0]));
  });
  app.patch("/api/v1/profile", async (req, res) => {
    const settings = profileSettings.parse(req.body);
    const { rows } = await db.query(
      "UPDATE owner SET profile_settings=$2 WHERE id=$1 AND state='active' RETURNING " +
        fields,
      [res.locals.actor, settings],
    );
    if (!rows.length) throw new Failure(401, "UNAUTHORIZED");
    res.json(ownProfile(rows[0]));
  });
  app.post("/api/v1/profile/search", async (req, res) => {
    const { login } = z.strictObject({ login: username }).parse(req.body);
    const { rows } = await db.query(
      "SELECT " +
        fields +
        " FROM owner WHERE login=$1 AND state='active' AND profile_settings @> '{\"discoverable\":true}'",
      [login],
    );
    if (!rows.length) throw new Failure(404, "NOT_FOUND");
    res.json(previewProfile(ownProfile(rows[0])));
  });
  security(
    app,
    db,
    limit,
    (id) => limits.delete(id),
    (res) => {
      res.clearCookie(name, opts);
    },
  );
  app.post("/api/v1/setup", async (req, res) => {
    const ip = limit(req, res),
      body = setup.parse(req.body);
    await atomic(db, async (c) => {
      const r = await c.query(
        "UPDATE instance SET name=$2,locale=$3,zone=$4,mode=$5,setup_hash=NULL WHERE setup_hash=$1 AND name IS NULL",
        [digest(body.token), body.name, body.locale, body.timeZone, body.mode],
      );
      if (!r.rowCount) throw new Failure(403, "FORBIDDEN");
      await createAccount(
        c,
        body.login,
        await passwordHash(body.password),
        true,
        false,
      );
    });
    limits.delete(ip);
    res.json({ status: "created" });
  });
  app.post("/api/v1/register", async (req, res) => {
    limit(req, res);
    const body = signup.parse(req.body);
    const status = await atomic(db, async (c) => {
      const mode = (
        await c.query(
          "SELECT mode FROM instance WHERE name IS NOT NULL FOR UPDATE",
        )
      ).rows[0]?.mode;
      if (!mode || mode === "admin") throw new Failure(403, "FORBIDDEN");
      if (
        mode === "invite" &&
        (!body.token ||
          !(
            await c.query(
              "DELETE FROM invites WHERE hash=$1 AND expires_at>now()",
              [digest(body.token)],
            )
          ).rowCount)
      )
        throw new Failure(403, "FORBIDDEN");
      await createAccount(
        c,
        body.login,
        await passwordHash(body.password),
        false,
        mode === "approval",
      );
      return mode === "approval" ? "pending" : "created";
    });
    res.json({ status });
  });
  app.post("/api/v1/auth/reset", async (req, res) => {
    const input = passwordReset.parse(req.body);
    const ip = limit(req, res);
    await redeemReset(db, input.token, input.password);
    limits.delete(ip);
    res.json({ ok: true });
  });
  app.post("/api/v1/auth/login", async (req, res) => {
    const body = credentials.parse(req.body);
    const ip = limit(req, res);
    const owner = (
      await db.query(
        "SELECT o.*,g.zone FROM owner o JOIN memberships m ON m.account_id=o.id JOIN gardens g ON g.id=m.garden_id WHERE login=$1 AND state='active'",
        [body.login],
      )
    ).rows[0];
    if (
      !owner ||
      !(await verify(owner.password_hash, body.password)) ||
      owner.login !== body.login
    )
      throw new Failure(401, "UNAUTHORIZED");
    const life = (body.remember ? 30 : 1) * 86400000;
    const token = randomBytes(32).toString("hex"),
      expiresAt = new Date(Date.now() + life);
    await atomic(db, async (c) => {
      const found = await c.query(
        "SELECT 1 FROM owner WHERE password_hash=$1 AND id=$2 AND state='active' FOR UPDATE",
        [owner.password_hash, owner.id],
      );
      if (!found.rowCount) throw new Failure(401, "UNAUTHORIZED");
      await checkFactor(c, owner.id, body.code);
      await c.query("DELETE FROM sessions WHERE expires_at<=now()");
      await c.query(
        "INSERT INTO sessions(token_hash,owner_id,expires_at,agent) VALUES($1,$3,$2,$4)",
        [
          digest(token),
          expiresAt,
          owner.id,
          (req.get("User-Agent") || "").slice(0, 512),
        ],
      );
    });
    limits.delete(ip);
    res.cookie(name, token, { ...opts, maxAge: life }).json({
      login: owner.login,
      expiresAt,
      ...calendar(new Date(), owner.zone),
    });
  });
  app.get("/api/v1/auth/session", (_req, res) => {
    res.json({
      ...res.locals.session,
      ...calendar(new Date(), res.locals.zone),
    });
  });
  app.post("/api/v1/auth/logout", async (_req, res) => {
    await db.query("DELETE FROM sessions WHERE token_hash=$1", [
      res.locals.hash,
    ]);
    res.clearCookie(name, opts).status(204).end();
  });
}
export function errors(
  e: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
) {
  const invalid = e instanceof z.ZodError;
  const bad = e instanceof SyntaxError || invalid;
  const status = e instanceof Failure ? e.status : bad ? 400 : 500;
  const code =
    e instanceof Failure ? e.code : bad ? "INVALID_INPUT" : "INTERNAL";
  const fields = invalid
    ? Object.fromEntries(
        e.issues.map((i) => [
          String(i.path[0] ?? "form"),
          (
            {
              name: "name",
              description: "description",
              careNotes: "notes",
              intervalDays: "interval",
              lastWateredOn: "date",
              wateredOn: "date",
            } as Record<string, string>
          )[String(i.path[0])] || "invalid",
        ]),
      )
    : undefined;
  res.status(status).json({ code, message: code, fields });
}
