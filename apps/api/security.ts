import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from "node:crypto";
import { readFileSync } from "node:fs";
import { TOTP, Secret } from "otpauth";
import { verify } from "argon2";
import type { Pool, PoolClient } from "pg";
import type { Express, Request, Response } from "express";
import { z } from "zod";
import { factorRequest } from "../../packages/contracts";
import { atomic } from "./core";
import { Failure } from "./auth";

function key() {
  const value = process.env.TOTP_KEY_FILE
    ? readFileSync(process.env.TOTP_KEY_FILE, "utf8").trim()
    : process.env.TOTP_KEY;
  if (!value || !/^[a-f0-9]{64}$/i.test(value)) return null;
  return Buffer.from(value, "hex");
}
function seedKey() {
  const value = key();
  if (!value) throw new Failure(503, "UNAVAILABLE");
  return value;
}
function seal(account: string, secret: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", seedKey(), iv);
  cipher.setAAD(Buffer.from(account));
  return Buffer.concat([
    iv,
    cipher.update(secret, "ascii"),
    cipher.final(),
    cipher.getAuthTag(),
  ]);
}
function open(account: string, blob: Buffer) {
  const cipher = createDecipheriv(
    "aes-256-gcm",
    seedKey(),
    blob.subarray(0, 12),
  );
  cipher.setAAD(Buffer.from(account));
  cipher.setAuthTag(blob.subarray(-16));
  return Buffer.concat([
    cipher.update(blob.subarray(12, -16)),
    cipher.final(),
  ]).toString("ascii");
}
const hash = (code: string) => createHash("sha256").update(code).digest();
function otp(login: string, secret: string) {
  return new TOTP({
    issuer: "Garden Calendar",
    label: login,
    secret,
    period: 30,
    digits: 6,
    algorithm: "SHA1",
  });
}
type Factor = {
  encrypted_seed: Buffer;
  pending_until: Date | null;
  last_step: string | null;
};
async function active(c: PoolClient, id: string) {
  return (
    await c.query<Factor>(
      "SELECT * FROM account_factors WHERE account_id=$1 AND pending_until IS NULL FOR UPDATE",
      [id],
    )
  ).rows[0];
}
async function consume(c: PoolClient, id: string, f: Factor, code: string) {
  if (!f.pending_until && /^[a-f0-9]{32}$/i.test(code)) {
    return !!(
      await c.query(
        "DELETE FROM recovery_codes WHERE account_id=$1 AND digest=$2",
        [id, hash(code.toLowerCase())],
      )
    ).rowCount;
  }
  if (!/^\d{6}$/.test(code)) return false;
  const timestamp = Date.now();
  const offset = otp(id, open(id, f.encrypted_seed)).validate({
    token: code,
    window: 1,
    timestamp,
  });
  if (offset === null) return false;
  const step = Math.floor(timestamp / 30000) + offset;
  if (f.last_step !== null && step <= Number(f.last_step)) return false;
  await c.query(
    "UPDATE account_factors SET last_step=$2,pending_until=NULL,pending_session=NULL WHERE account_id=$1",
    [id, step],
  );
  return true;
}
// Call after locking the account and before issuing a session in the same transaction.
export async function checkFactor(c: PoolClient, id: string, code?: string) {
  const f = await active(c, id);
  if (!f) return;
  if (!code) throw new Failure(403, "FACTOR_REQUIRED");
  if (!(await consume(c, id, f, code))) throw new Failure(401, "UNAUTHORIZED");
}
function label(ua: string) {
  const browser = /Edg\//.test(ua)
    ? "Edge"
    : /Firefox|FxiOS/.test(ua)
      ? "Firefox"
      : /Chrome|CriOS/.test(ua)
        ? "Chrome"
        : /Safari/.test(ua)
          ? "Safari"
          : "";
  const os = /Android/.test(ua)
    ? "Android"
    : /iPhone|iPad/.test(ua)
      ? "iOS"
      : /Windows/.test(ua)
        ? "Windows"
        : /Macintosh/.test(ua)
          ? "macOS"
          : /Linux/.test(ua)
            ? "Linux"
            : "";
  return [browser, os].filter(Boolean).join(" · ");
}
export function security(
  app: Express,
  db: Pool,
  limit: (req: Request, res: Response) => string,
  reset: (id: string) => void,
  clear: (res: Response) => void,
) {
  const route = "/api/v1/auth/devices";
  app.get(route, async (_req, res) => {
    const id = res.locals.actor;
    const devices = await db.query(
      'SELECT id,token_hash=$2 AS current,agent,created_at AS "createdAt",last_seen AS "lastSeen",expires_at AS "expiresAt" FROM sessions WHERE owner_id=$1 AND expires_at>now() ORDER BY current DESC,last_seen DESC',
      [id, res.locals.hash],
    );
    const {
      rows: [status],
    } = await db.query(
      "SELECT EXISTS(SELECT 1 FROM account_factors WHERE account_id=$1 AND pending_until IS NULL) enabled,(SELECT count(*)::int FROM recovery_codes WHERE account_id=$1) remaining",
      [id],
    );
    res.json({
      ...status,
      available: !!key(),
      devices: devices.rows.map((d) => ({ ...d, agent: label(d.agent) })),
    });
  });
  app.delete(route + "/:id", async (req, res) => {
    const r = await db.query(
      "DELETE FROM sessions WHERE owner_id=$1 AND id=$2 RETURNING token_hash=$3 AS current",
      [res.locals.actor, z.uuid().parse(req.params.id), res.locals.hash],
    );
    if (!r.rowCount) throw new Failure(404, "NOT_FOUND");
    if (r.rows[0].current) clear(res);
    res.status(204).end();
  });
  app.delete(route, async (_req, res) => {
    await db.query("DELETE FROM sessions WHERE owner_id=$1", [
      res.locals.actor,
    ]);
    clear(res);
    res.status(204).end();
  });
  app.post("/api/v1/auth/factor", async (req, res) => {
    const { action, password, code = "" } = factorRequest.parse(req.body);
    const id = res.locals.actor,
      bucket = limit(req, res);
    const result = await atomic(db, async (c) => {
      const account = (
        await c.query(
          "SELECT login,password_hash FROM owner WHERE id=$1 AND state='active' FOR UPDATE",
          [id],
        )
      ).rows[0];
      const session = (
        await c.query(
          "SELECT id FROM sessions WHERE owner_id=$1 AND token_hash=$2 AND expires_at>now() FOR UPDATE",
          [id, res.locals.hash],
        )
      ).rows[0];
      if (
        !account ||
        !session ||
        !(await verify(account.password_hash, password))
      )
        throw new Failure(403, "FORBIDDEN");
      const current = await active(c, id);
      if (action === "start") {
        if (current) throw new Failure(409, "CONFLICT");
        const secret = new Secret({ size: 20 }).base32;
        await c.query(
          "INSERT INTO account_factors(account_id,encrypted_seed,pending_until,pending_session) VALUES($1,$2,now()+interval '10 minutes',$3) ON CONFLICT(account_id) DO UPDATE SET encrypted_seed=excluded.encrypted_seed,pending_until=excluded.pending_until,pending_session=excluded.pending_session",
          [id, seal(id, secret), session.id],
        );
        return { secret, uri: otp(account.login, secret).toString() };
      }
      const factor =
        action === "confirm"
          ? (
              await c.query<Factor>(
                "SELECT * FROM account_factors WHERE account_id=$1 AND pending_session=$2 AND pending_until>now() FOR UPDATE",
                [id, session.id],
              )
            ).rows[0]
          : current;
      if (!factor || !(await consume(c, id, factor, code)))
        throw new Failure(403, "FORBIDDEN");
      await c.query(
        "INSERT INTO account_audit(actor,target,action) VALUES($1,$1,$2)",
        [id, "totp." + action],
      );
      if (action !== "rotate")
        await c.query("DELETE FROM sessions WHERE owner_id=$1 AND id<>$2", [
          id,
          session.id,
        ]);
      if (action === "disable") {
        await c.query("DELETE FROM account_factors WHERE account_id=$1", [id]);
        return { ok: true };
      }
      const codes = Array.from({ length: 10 }, () =>
        randomBytes(16).toString("hex"),
      );
      await c.query("DELETE FROM recovery_codes WHERE account_id=$1", [id]);
      await c.query(
        "INSERT INTO recovery_codes(account_id,digest) SELECT $1,unnest($2::bytea[])",
        [id, codes.map(hash)],
      );
      return { codes };
    });
    reset(bucket);
    res.json(result);
  });
}
