import { setTimeout as pause } from "node:timers/promises";
import { config, pool } from "./core";
import { relay } from "./jobs";
import { openQueue } from "./postgres-queue";
import { buildExport } from "./exports";

async function run() {
  const db = pool();
  const queue = await openQueue(config().DATABASE_URL);
  let stopped = false;
  const stop = () => {
    stopped = true;
  };
  process.once("SIGTERM", stop);
  process.once("SIGINT", stop);
  try {
    await queue.consume((id) => buildExport(db, id));
    let cleanup = 0;
    while (!stopped) {
      try {
        if (Date.now() >= cleanup) {
          await db.query(
            "DELETE FROM personal_exports WHERE expires_at<=now() OR (payload IS NULL AND requested_at<=now()-interval '30 minutes')",
          );
          cleanup = Date.now() + 60000;
        }
        if (!(await relay(db, queue))) await pause(1000);
      } catch {
        console.error("Dispatch unavailable");
        await pause(2000);
      }
    }
  } finally {
    await queue.close();
    await db.end();
  }
}
run().catch(() => {
  console.error("Worker unavailable");
  process.exitCode = 1;
});
