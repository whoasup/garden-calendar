import { expect, test } from "vitest";
import { randomUUID } from "node:crypto";
import { atomic } from "../../apps/api/core";
import { Pool } from "pg";
import { readFileSync } from "node:fs";
import { enqueue, relay, type Work } from "../../apps/api/jobs";
import { openQueue } from "../../apps/api/postgres-queue";

test("ID06.1 ID06.3 ID06.4 rollback and durable retry across adapters", async () => {
  if (!process.env.DATABASE_URL?.endsWith("/garden_test"))
    throw Error("test only");
  const schema = "jobs" + randomUUID().replaceAll("-", "");
  const local = schema + "_domain";
  const db = new Pool({
    connectionString: process.env.DATABASE_URL,
    options: "-c search_path=" + local,
  });
  const work: Work = {
    id: randomUUID(),
    kind: "export",
    resource: randomUUID(),
    after: new Date(),
  };
  try {
    await db.query("CREATE SCHEMA " + local);
    for (const file of ["014_outbox", "021_dispatch_retry"])
      await db.query(readFileSync("apps/api/db/" + file + ".sql", "utf8"));
    await expect(
      atomic(db, async (c) => {
        await enqueue(c, work);
        throw Error("undo");
      }),
    ).rejects.toThrow("undo");
    const pending = async () =>
      (await db.query("select 1 from job_outbox where id=$1", [work.id]))
        .rowCount;
    expect(await pending()).toBe(0);
    await atomic(db, (c) => enqueue(c, work));
    const attempts: Work[] = [];
    await expect(
      relay(db, {
        send: async (job) => {
          attempts.push(job);
          throw Error("offline");
        },
      }),
    ).rejects.toThrow("offline");
    expect(await pending()).toBe(1);
    expect(attempts).toEqual([work]);
    const queue = await openQueue(process.env.DATABASE_URL, schema);
    try {
      // Simulate a successful send followed by a lost acknowledgement.
      await queue.send(work);
      await db.query("UPDATE job_outbox SET retry_at=now()");
      await relay(db, queue);
      await expect(
        queue.send({ ...work, resource: randomUUID() }),
      ).rejects.toThrow("Unconfirmed queue delivery");
      expect(await pending()).toBe(0);
      const job = await queue.read(work.id);
      expect(job?.id).toBe(work.id);
      expect(job?.data).toEqual({ kind: work.kind, resource: work.resource });
      expect(job?.startAfter.toISOString()).toBe(work.after.toISOString());
    } finally {
      await queue.close();
    }
  } finally {
    await db.query("DROP SCHEMA IF EXISTS " + schema + " CASCADE");
    await db.query("DROP SCHEMA IF EXISTS " + local + " CASCADE");
    await db.end();
  }
}, 30000);
