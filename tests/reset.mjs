import "./check-db.mjs";
import pg from "pg";
const url = new URL(process.env.DATABASE_URL);
if (
  !["127.0.0.1", "localhost"].includes(url.hostname) ||
  url.pathname !== "/garden_test"
)
  throw Error("An isolated local garden_test is required");
const db = new pg.Client({ connectionString: url.href });
await db.connect();
if (
  (await db.query("SELECT current_database() AS db")).rows[0].db !==
  "garden_test"
)
  throw Error("Wrong test database");
await db.query("TRUNCATE TABLE waterings,plants,sessions");
await db.query("UPDATE owner SET preferences='{}' WHERE login='owner'");
await db.end();
