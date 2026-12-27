import { randomBytes, createHash } from "node:crypto";
import { hash, verify, argon2id } from "argon2";
import type { Pool } from "pg";
import { parse } from "cookie";
import type { Request, Response, NextFunction, Express } from "express";
import { z } from "zod";
import { atomic, calendar, config } from "./core";
import { credentials, username, tokenName } from "../../packages/contracts";
const life = 30 * 86400000;
const digest = (token: string) => createHash("sha256").update(token).digest();
const passwordHash = (password: string) =>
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
    const current = (await c.query("SELECT login FROM owner")).rows[0];
    if (current && login !== current.login)
      throw Error("Different owner exists");
    if (rotate) {
      if (!current) throw Error("Missing owner");
      await c.query("UPDATE owner SET password_hash=$1", [secret]);
      await c.query("DELETE FROM sessions");
    } else if (!current)
      await c.query("INSERT INTO owner(login,password_hash) VALUES($1,$2)", [
        login,
        secret,
      ]);
  });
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
    if (req.method === "POST" && req.path === "/auth/login") return next();
    const token = parse(req.headers.cookie || "")[name];
    if (!token) throw new Failure(401, "UNAUTHORIZED");
    const session = (
      await db.query(
        "SELECT o.login,s.expires_at FROM sessions s JOIN owner o ON s.owner_id=o.id WHERE token_hash=$1 AND expires_at>now()",
        [digest(token)],
      )
    ).rows[0];
    if (!session) throw new Failure(401, "UNAUTHORIZED");
    res.locals.session = {
      login: session.login,
      expiresAt: session.expires_at,
    };
    res.locals.hash = digest(token);
    next();
  });
  app.post("/api/v1/auth/login", async (req, res) => {
    const ip = req.ip || "unknown";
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
    const body = credentials.parse(req.body);
    bucket.count++;
    const owner = (await db.query("SELECT * FROM owner")).rows[0];
    if (
      !owner ||
      !(await verify(owner.password_hash, body.password)) ||
      owner.login !== body.login
    )
      throw new Failure(401, "UNAUTHORIZED");
    const token = randomBytes(32).toString("hex"),
      expiresAt = new Date(Date.now() + life);
    await atomic(db, async (c) => {
      const found = await c.query(
        "SELECT 1 FROM owner WHERE password_hash=$1 FOR SHARE",
        [owner.password_hash],
      );
      if (!found.rowCount) throw new Failure(401, "UNAUTHORIZED");
      await c.query("DELETE FROM sessions WHERE expires_at<=now()");
      await c.query(
        "INSERT INTO sessions(token_hash,owner_id,expires_at) VALUES($1,1,$2)",
        [digest(token), expiresAt],
      );
    });
    limits.delete(ip);
    res
      .cookie(name, token, { ...opts, maxAge: life })
      .json({ login: owner.login, expiresAt, ...calendar() });
  });
  app.get("/api/v1/auth/session", (_req, res) => {
    res.json({ ...res.locals.session, ...calendar() });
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
