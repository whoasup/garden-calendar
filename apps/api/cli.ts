import { readFileSync, readdirSync } from "node:fs";
import { pool, atomic } from "./core";
const command = process.argv[2];
const db = pool(command === "migrate");
async function run() {
  if (command === "migrate")
    return atomic(db, async (c) => {
      await c.query("SELECT pg_advisory_xact_lock(124321)");
      await c.query(
        "CREATE TABLE IF NOT EXISTS schema_versions(file text primary key, applied_at timestamptz default now())",
      );
      for (const file of readdirSync("apps/api/db")
        .filter((x) => x.endsWith(".sql"))
        .sort()) {
        if (
          (await c.query("SELECT 1 FROM schema_versions WHERE file=$1", [file]))
            .rowCount
        )
          continue;
        await c.query(readFileSync("apps/api/db/" + file, "utf8"));
        await c.query("INSERT INTO schema_versions(file) VALUES($1)", [file]);
        console.log("Applied", file);
      }
    });
  throw Error("Unknown command");
}
run()
  .catch((e) => {
    console.error("Command failed", e.code || "Check settings and input");
    process.exitCode = 1;
  })
  .finally(() => db.end());
