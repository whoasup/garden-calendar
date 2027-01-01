import "./check-db.mjs";
import { Client } from "pg";
import { randomUUID, randomBytes, createHash } from "node:crypto";
import { application } from "../dist/apps/api/main.js";
import { pool } from "../dist/apps/api/core.js";
const url = new URL(process.env.DATABASE_URL);
if (
  !["localhost", "127.0.0.1"].includes(url.hostname) ||
  url.pathname !== "/garden_test"
)
  throw Error("Test DB required");
const db = pool(),
  c = new Client({ connectionString: url.href });
await c.connect();
if ((await c.query("SELECT count(*) FROM plants")).rows[0].count !== "0")
  throw Error("Use an empty test collection");
const app = await application(db),
  token = randomBytes(32).toString("hex"),
  key = createHash("sha256").update(token).digest();
const prefix = randomUUID();
try {
  await c.query(
    "INSERT INTO sessions(token_hash,owner_id,expires_at) SELECT $1,id,now()+interval '1 hour' FROM owner WHERE login='owner'",
    [key],
  );
  await c.query(
    `WITH inserted AS (INSERT INTO plants(garden_id,name,interval_days) SELECT (SELECT garden_id FROM memberships m JOIN owner o ON o.id=m.account_id WHERE login='owner'), $1::text || '-' || n,7 FROM generate_series(1,500) n RETURNING id)
 INSERT INTO waterings(plant_id,watered_on) SELECT id,current_date-n FROM inserted CROSS JOIN generate_series(1,20) n`,
    [prefix],
  );
  await app.listen(0, "127.0.0.1");
  for (const [label, q] of [
    ["list", ""],
    ["search", prefix + "-4"],
  ]) {
    const durations = [];
    for (let i = 0; i < 110; i++) {
      const start = performance.now();
      const r = await fetch((await app.getUrl()) + "/api/v1/plants?q=" + q, {
        headers: { cookie: "plant_dev=" + token },
      });
      const body = await r.json();
      if (!r.ok || !body.items.length || body.items.length !== (q ? 111 : 500))
        throw Error("Invalid response");
      if (i >= 10) durations.push(performance.now() - start);
    }
    const p95 = durations.sort((a, b) => a - b)[94];
    console.log(label, "p95", p95.toFixed(1), "ms");
    if (p95 > 500) process.exitCode = 1;
  }
} finally {
  await c.query("DELETE FROM plants WHERE name LIKE $1", [prefix + "-%"]);
  await c.query("DELETE FROM sessions WHERE token_hash=$1", [key]);
  await app.close();
  await db.end();
  await c.end();
}
