import { config } from "./core";
import { issueReset, resetFactor } from "./recovery";
import { seed } from "./catalog";
import { issueToken, provision } from "./auth";
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { pool, atomic } from "./core";
const command = process.argv[2];
const db = pool(command === "migrate");
async function run() {
  if (command === "reset-link") {
    const token = await issueReset(db, process.argv[3]);
    console.log(
      config().APP_ORIGIN +
        "/" +
        (process.argv[4] === "ru" ? "ru" : "en") +
        "/reset#" +
        token,
    );
    return;
  }
  if (command === "reset-factor" && process.argv[4] === "--confirm") {
    await resetFactor(db, process.argv[3]);
    return;
  }
  if (command === "setup-token" || command === "invite") {
    console.log(await issueToken(db, command === "setup-token"));
    return;
  }
  if (command === "seed") return seed(db);
  if (command === "migrate")
    return atomic(db, async (c) => {
      await c.query("SELECT pg_advisory_xact_lock(124321)");
      if (
        (
          await c.query(
            "SELECT to_regclass('owner') IS NOT NULL AND to_regclass('instance') IS NULL AS legacy",
          )
        ).rows[0].legacy
      )
        throw Error("Fresh installation required");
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
  if (command === "create" || command === "rotate") {
    const tty = process.stdin.isTTY;
    let input = "";
    if (tty) {
      process.stderr.write("Password (15–128 characters): ");
      execFileSync("stty", ["-echo"], { stdio: "inherit" });
    }
    try {
      process.stdin.setEncoding("utf8");
      for await (const chunk of process.stdin) {
        input += chunk;
        if (input.includes("\n")) break;
      }
    } finally {
      if (tty) {
        execFileSync("stty", ["echo"], { stdio: "inherit" });
        process.stderr.write("\n");
      }
    }
    await provision(
      db,
      process.env.OWNER_LOGIN || "owner",
      input.replace(/\r?\n$/, ""),
      command === "rotate",
    );
    console.log("Owner ready");
    return;
  }
  throw Error("Unknown command");
}
run()
  .catch((e) => {
    console.error("Command failed", e.code || "Check settings and input");
    process.exitCode = 1;
  })
  .finally(() => db.end());
