import { readFileSync } from "node:fs";
import { Pool, types, type PoolClient } from "pg";
import { z } from "zod";
export const zone = "Europe/Moscow";
export function calendar(now = new Date()) {
  const today = new Intl.DateTimeFormat("sv-SE", { timeZone: zone }).format(
    now,
  );
  const nextMidnight = new Date(
    Date.parse(today + "T00:00:00+03:00") + 86400000,
  ).toISOString();
  return { today, serverNow: now.toISOString(), nextMidnight, timeZone: zone };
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
