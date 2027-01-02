import { expect, test } from "vitest";
import { randomUUID } from "node:crypto";
import { pool, atomic } from "../../apps/api/core";
import { enqueue, relay, type Work } from "../../apps/api/jobs";
import { openQueue } from "../../apps/api/postgres-queue";

test("ID06.1 ID06.3 ID06.4 rollback and durable retry across adapters", async () => {
  if (!process.env.DATABASE_URL?.endsWith("/garden_test"))
    throw Error("test only");
  const db = pool();
  const schema = "jobs" + randomUUID().replaceAll("-", "");
  const work: Work = {
    id: randomUUID(),
    kind: "export",
    resource: randomUUID(),
    after: new Date(),
  };
  try {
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
      await relay(db, queue);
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
    await db.end();
  }
}, 30000);
