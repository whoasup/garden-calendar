import { randomBytes, createHash } from "node:crypto";
import type { Pool, PoolClient } from "pg";
import { username } from "../../packages/contracts";
import { atomic } from "./core";
import { Failure, passwordHash } from "./auth";

const digest = (s: string) => createHash("sha256").update(s).digest();
async function account(c: PoolClient, login: string) {
  const id = (
    await c.query(
      "SELECT id FROM owner WHERE login=$1 AND state='active' FOR UPDATE",
      [username.parse(login)],
    )
  ).rows[0]?.id;
  if (!id) throw Error("Unknown account");
  return id;
}
async function audit(c: PoolClient, id: string, action: string) {
  await c.query(
    "INSERT INTO account_audit(actor,target,action) VALUES($1,$1,$2)",
    [id, action],
  );
}
export function issueReset(db: Pool, login: string) {
  return atomic(db, async (c) => {
    const id = await account(c, login);
    const token = randomBytes(32).toString("hex");
    await c.query(
      "INSERT INTO password_resets(account_id,digest,expires_at) VALUES($1,$2,now()+interval '30 minutes') ON CONFLICT(account_id) DO UPDATE SET digest=excluded.digest,expires_at=excluded.expires_at",
      [id, digest(token)],
    );
    await audit(c, id, "operator.password-link");
    return token;
  });
}
export function resetFactor(db: Pool, login: string) {
  return atomic(db, async (c) => {
    const id = await account(c, login);
    await c.query("DELETE FROM account_factors WHERE account_id=$1", [id]);
    await c.query("DELETE FROM password_resets WHERE account_id=$1", [id]);
    await c.query("DELETE FROM sessions WHERE owner_id=$1", [id]);
    await audit(c, id, "operator.factor-reset");
  });
}
export function redeemReset(db: Pool, token: string, password: string) {
  return atomic(db, async (c) => {
    const proof = digest(token);
    const id = (
      await c.query(
        "SELECT o.id FROM owner o JOIN password_resets r ON r.account_id=o.id WHERE r.digest=$1 AND o.state='active' FOR UPDATE OF o",
        [proof],
      )
    ).rows[0]?.id;
    if (
      !id ||
      !(
        await c.query(
          "DELETE FROM password_resets WHERE account_id=$1 AND digest=$2 AND expires_at>clock_timestamp()",
          [id, proof],
        )
      ).rowCount
    )
      throw new Failure(403, "FORBIDDEN");
    await c.query("UPDATE owner SET password_hash=$2 WHERE id=$1", [
      id,
      await passwordHash(password),
    ]);
    await c.query("DELETE FROM sessions WHERE owner_id=$1", [id]);
    await c.query(
      "DELETE FROM account_factors WHERE account_id=$1 AND pending_until IS NOT NULL",
      [id],
    );
    await audit(c, id, "password.reset");
  });
}
