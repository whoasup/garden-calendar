import { snapshot, verifyMail } from "./diagnostics";
import type { Express } from "express";
import type { Pool, PoolClient } from "pg";
import { z } from "zod";
import {
  registration,
  serverSettings,
  adminCreate,
  accountDecision,
} from "../../packages/contracts";
import { atomic } from "./core";
import {
  issueToken,
  passwordHash,
  createAccount,
  createGarden,
  Failure,
} from "./auth";

async function requireAdmin(c: PoolClient, actor: string) {
  const admin = await c.query(
    "SELECT 1 FROM owner WHERE id=$1 AND admin AND state='active' FOR SHARE",
    [actor],
  );
  if (!admin.rowCount) throw new Failure(403, "FORBIDDEN");
}
async function authorize(c: PoolClient, actor: string, hash: Buffer) {
  // Serialize policy and account transitions before checking privileges.
  await c.query("SELECT singleton FROM instance FOR UPDATE");
  await requireAdmin(c, actor);
  if (
    !(
      await c.query(
        "SELECT 1 FROM sessions WHERE token_hash=$1 AND owner_id=$2 AND expires_at>clock_timestamp() AND created_at>clock_timestamp()-interval '15 minutes' FOR SHARE",
        [hash, actor],
      )
    ).rowCount
  )
    throw new Failure(403, "FORBIDDEN");
}
export function administration(app: Express, db: Pool) {
  const route = "/api/v1/admin";
  app.get(route + "/diagnostics", async (_, res) => {
    const data = await atomic(db, async (c) => {
      await requireAdmin(c, res.locals.actor);
      return snapshot(c);
    });
    res.json(data);
  });
  app.post(route + "/smtp/verify", async (req, res) => {
    z.strictObject({}).parse(req.body);
    const actor = res.locals.actor;
    await atomic(db, async (c) => {
      await authorize(c, actor, res.locals.hash);
      await c.query(
        "INSERT INTO account_audit(actor,target,action) VALUES($1,$1,'smtpCheck')",
        [actor],
      );
    });
    // Release all database locks before contacting the configured relay.
    res.json({ status: await verifyMail() });
  });
  app.get(route + "/accounts", async (_, res) => {
    const data = await atomic(db, async (c) => {
      await requireAdmin(c, res.locals.actor);
      const { mode, ...settings } = (
        await c.query(
          'SELECT mode,name,zone AS "timeZone",account_limit AS "accountLimit" FROM instance',
        )
      ).rows[0];
      const accounts = (
        await c.query(
          "SELECT login,admin,state FROM owner ORDER BY (state='pending') DESC,login",
        )
      ).rows;
      const invites = (
        await c.query(
          "SELECT id,expires_at AS expires FROM invites WHERE expires_at>now() ORDER BY expires_at DESC",
        )
      ).rows;
      const audit = (
        await c.query(
          "SELECT a.login AS actor,t.login AS target,e.action,e.recorded_at AS at FROM account_audit e LEFT JOIN owner a ON a.id=e.actor LEFT JOIN owner t ON t.id=e.target WHERE e.action IN ('approve','reject','block','unblock','grant','revoke','terminate','create','invite','cancel','settings','smtpCheck') OR e.action LIKE 'policy.%' ORDER BY e.recorded_at DESC LIMIT 20",
        )
      ).rows;
      return { mode, settings, accounts, invites, audit };
    });
    res.json(data);
  });
  app.post(route + "/settings", async (req, res) => {
    const { name, timeZone, accountLimit } = serverSettings.parse(req.body);
    await atomic(db, async (c) => {
      const actor = res.locals.actor;
      await authorize(c, actor, res.locals.hash);
      const updated = await c.query(
        "UPDATE instance SET name=$1,zone=$2,account_limit=$3 WHERE $3::integer IS NULL OR $3 >= (SELECT count(*) FROM owner)",
        [name, timeZone, accountLimit],
      );
      if (!updated.rowCount) throw new Failure(409, "ACCOUNT_LIMIT");
      await c.query(
        "INSERT INTO account_audit(actor,target,action) VALUES($1,$1,'settings')",
        [actor],
      );
    });
    res.json({ ok: true });
  });
  app.post(route + "/policy", async (req, res) => {
    const { mode } = z.strictObject({ mode: registration }).parse(req.body);
    await atomic(db, async (c) => {
      const actor = res.locals.actor;
      await authorize(c, actor, res.locals.hash);
      await c.query("UPDATE instance SET mode=$1", [mode]);
      if (mode !== "invite") await c.query("DELETE FROM invites");
      await c.query(
        "INSERT INTO account_audit(actor,target,action) VALUES($1,$1,$2)",
        [actor, "policy." + mode],
      );
    });
    res.json({ ok: true });
  });
  app.post(route + "/invites", async (req, res) => {
    const { id } = z.strictObject({ id: z.uuid().optional() }).parse(req.body);
    const data = await atomic(db, async (c) => {
      const actor = res.locals.actor;
      await authorize(c, actor, res.locals.hash);
      await c.query(
        "INSERT INTO account_audit(actor,target,action) VALUES($1,$1,$2)",
        [actor, id ? "cancel" : "invite"],
      );
      if (!id) {
        if (
          !(await c.query("SELECT 1 FROM instance WHERE mode='invite'"))
            .rowCount
        )
          throw new Failure(409, "CONFLICT");
        return { token: await issueToken(c, false) };
      }
      if (!(await c.query("DELETE FROM invites WHERE id=$1", [id])).rowCount)
        throw new Failure(409, "CONFLICT");
      return { ok: true };
    });
    res.json(data);
  });
  app.post("/api/v1/admin/create", async (req, res) => {
    const { login, password } = adminCreate.parse(req.body);
    await atomic(db, async (c) => {
      await authorize(c, res.locals.actor, res.locals.hash);
      const id = await createAccount(
        c,
        login,
        await passwordHash(password),
        false,
        false,
      );
      await c.query(
        "INSERT INTO account_audit(actor,target,action) VALUES($1,$2,'create')",
        [res.locals.actor, id],
      );
    });
    res.json({ ok: true });
  });
  app.post("/api/v1/admin/accounts", async (req, res) => {
    const { login, action } = accountDecision.parse(req.body);
    await atomic(db, async (c) => {
      await authorize(c, res.locals.actor, res.locals.hash);
      const state =
        action === "approve" || action === "reject"
          ? "pending"
          : action === "unblock"
            ? "blocked"
            : "active";
      const row = (
        await c.query(
          "SELECT id,admin FROM owner WHERE login=$1 AND state=$2 FOR UPDATE",
          [login, state],
        )
      ).rows[0];
      if (
        !row ||
        (action === "grant" && row.admin) ||
        (action === "revoke" && !row.admin)
      )
        throw new Failure(409, "CONFLICT");
      if (
        row.admin &&
        (action === "block" || action === "revoke") &&
        !(
          await c.query(
            "SELECT 1 FROM owner WHERE admin AND state='active' AND id<>$1",
            [row.id],
          )
        ).rowCount
      )
        throw new Failure(409, "CONFLICT");
      if (action === "terminate")
        await c.query("DELETE FROM sessions WHERE owner_id=$1", [row.id]);
      else if (action === "grant" || action === "revoke") {
        await c.query("UPDATE owner SET admin=$2 WHERE id=$1", [
          row.id,
          action === "grant",
        ]);
        await c.query("DELETE FROM sessions WHERE owner_id=$1", [row.id]);
      } else if (action === "reject")
        await c.query("DELETE FROM owner WHERE id=$1", [row.id]);
      else {
        await c.query("UPDATE owner SET state=$2 WHERE id=$1", [
          row.id,
          action === "block" ? "blocked" : "active",
        ]);
        if (action === "approve") await createGarden(c, row.id);
        if (action === "block")
          await c.query("DELETE FROM sessions WHERE owner_id=$1", [row.id]);
      }
      await c.query(
        "INSERT INTO account_audit(actor,target,action) VALUES($1,$2,$3)",
        [res.locals.actor, row.id, action],
      );
    });
    res.json({ ok: true });
  });
}
