import type { Express } from "express";
import type { Pool, PoolClient } from "pg";
import { adminCreate, accountDecision } from "../../packages/contracts";
import { atomic } from "./core";
import { passwordHash, createAccount, createGarden, Failure } from "./auth";

async function requireAdmin(c: PoolClient, actor: string) {
  const admin = await c.query(
    "SELECT 1 FROM owner WHERE id=$1 AND admin AND state='active' FOR SHARE",
    [actor],
  );
  if (!admin.rowCount) throw new Failure(403, "FORBIDDEN");
}
export function administration(app: Express, db: Pool) {
  app.post("/api/v1/admin/create", async (req, res) => {
    const { login, password } = adminCreate.parse(req.body);
    await atomic(db, async (c) => {
      await requireAdmin(c, res.locals.actor);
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
      await requireAdmin(c, res.locals.actor);
      const state =
        action === "block"
          ? "active"
          : action === "unblock"
            ? "blocked"
            : "pending";
      const row = (
        await c.query(
          "SELECT id FROM owner WHERE login=$1 AND state=$2 AND NOT admin FOR UPDATE",
          [login, state],
        )
      ).rows[0];
      if (!row) throw new Failure(409, "CONFLICT");
      if (action === "reject")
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
