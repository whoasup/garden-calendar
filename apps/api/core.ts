import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { readFileSync } from "node:fs";
import { Pool, types, type PoolClient } from "pg";
import { z } from "zod";
export const zone = "Europe/Moscow";
export function calendar(now = new Date(), timeZone = zone) {
  const format = new Intl.DateTimeFormat("sv-SE", { timeZone });
  const today = format.format(now);
  // Find the first second of the next local date, including short or long DST days.
  let lo = Math.floor(now.getTime() / 1000),
    hi = lo + 48 * 3600;
  while (hi - lo > 1) {
    const mid = Math.floor((hi + lo) / 2);
    if (format.format(mid * 1000) === today) lo = mid;
    else hi = mid;
  }
  return {
    today,
    serverNow: now.toISOString(),
    nextMidnight: new Date(hi * 1000).toISOString(),
    timeZone,
  };
}
export function config(migrate = false) {
  const key =
    migrate && process.env.MIGRATION_DATABASE_URL_FILE
      ? "MIGRATION_DATABASE_URL"
      : "DATABASE_URL";
  const file = process.env[key + "_FILE"];
  const url = file ? readFileSync(file, "utf8").trim() : process.env[key];
  const check = z
    .object({
      DATABASE_URL: z.string().regex(/^postgres(ql)?:\/\//),
      APP_TIME_ZONE: z.literal(zone),
      APP_ORIGIN: z.url(),
    })
    .safeParse({ ...process.env, DATABASE_URL: url });
  if (!check.success)
    throw Error(
      "Invalid configuration: " +
        check.error.issues.map((i) => i.path[0]).join(", "),
    );
  const origin = new URL(check.data.APP_ORIGIN);
  if (
    origin.origin !== check.data.APP_ORIGIN ||
    (process.env.NODE_ENV === "production" && origin.protocol !== "https:")
  )
    throw Error("Invalid APP_ORIGIN");
  return check.data;
}
types.setTypeParser(1082, (v) => v);
export function pool(migrate = false) {
  const db = new Pool({
    connectionString: config(migrate).DATABASE_URL,
    connectionTimeoutMillis: 1800,
    statement_timeout: 5000,
  });
  db.on("error", () => console.error("Database connection unavailable"));
  return db;
}
export async function atomic<T>(db: Pool, run: (c: PoolClient) => Promise<T>) {
  const c = await db.connect();
  try {
    await c.query("BEGIN");
    const value = await run(c);
    await c.query("COMMIT");
    return value;
  } catch (e) {
    await c.query("ROLLBACK");
    throw e;
  } finally {
    c.release();
  }
}

export function scoped<T>(
  db: Pool,
  actor: string,
  run: (c: PoolClient) => Promise<T>,
) {
  return atomic(db, async (c) => {
    await drizzle(c).execute(
      sql`SELECT set_config('garden.actor',${actor},true)`,
    );
    return run(c);
  });
}
