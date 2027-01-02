import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { Pool } from "pg";
import { expect, test } from "vitest";
import { atomic } from "../../apps/api/core";
import { enqueue, relay, type Work } from "../../apps/api/jobs";

test("ID06.1 ID06.4 rollback, lost acknowledgement and parallel retry", async () => {
  if (!process.env.DATABASE_URL?.endsWith("/garden_test"))
    throw Error("Disposable database required");
  const schema = "jobs_" + randomUUID().replaceAll("-", "");
  const db = new Pool({
    connectionString: process.env.DATABASE_URL,
    options: "-c search_path=" + schema,
  });
  try {
    await db.query("CREATE SCHEMA " + schema);
    await db.query(readFileSync("apps/api/db/014_outbox.sql", "utf8"));
    await db.query(readFileSync("apps/api/db/021_dispatch_retry.sql", "utf8"));
    const job: Work = {
      id: randomUUID(),
      kind: "export",
      resource: randomUUID(),
      after: new Date(Date.now() + 60000),
    };
    const received: Work[] = [];
    const queue = {
      async send(j: Work) {
        received.push(j);
        if (received.length === 1) throw Error("lost ack");
      },
    };
    await expect(
      atomic(db, async (c) => {
        await enqueue(c, job);
        throw Error("rollback");
      }),
    ).rejects.toThrow("rollback");
    expect(await relay(db, queue)).toBe(false);
    await atomic(db, (c) => enqueue(c, job));
    await expect(relay(db, queue)).rejects.toThrow("lost ack");
    expect(await relay(db, queue)).toBe(false);
    const next = {
      ...job,
      id: randomUUID(),
      resource: randomUUID(),
      after: new Date(job.after.getTime() + 1000),
    };
    await atomic(db, (c) => enqueue(c, next));
    expect(await relay(db, queue)).toBe(true);
    await db.query("UPDATE job_outbox SET retry_at=now()");
    expect(
      (await Promise.all([relay(db, queue), relay(db, queue)])).sort(),
    ).toEqual([false, true]);
    expect(received).toEqual([job, next, job]);
    const offline = {
      async send() {
        throw Error("offline");
      },
    };
    await atomic(db, (c) => enqueue(c, { ...job, id: randomUUID() }));
    for (const seconds of [5, 10, 20, 40, 80, 160, 300, 300]) {
      await db.query("UPDATE job_outbox SET retry_at=now()");
      await expect(relay(db, offline)).rejects.toThrow("offline");
      const { rows } = await db.query(
        "SELECT extract(epoch from retry_at - clock_timestamp())::float8 AS delay FROM job_outbox",
      );
      expect(rows[0].delay).toBeGreaterThan(seconds - 2);
      expect(rows[0].delay).toBeLessThanOrEqual(seconds);
    }
  } finally {
    await db.query("DROP SCHEMA " + schema + " CASCADE");
    await db.end();
  }
});
