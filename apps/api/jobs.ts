import type { Pool, PoolClient } from "pg";
import { atomic } from "./core";
export type Work = {
  id: string;
  kind: "export" | "erase";
  resource: string;
  after: Date;
};
export interface JobQueue {
  send(job: Work): Promise<void>;
}
export async function enqueue(c: PoolClient, job: Work) {
  await c.query(
    "INSERT INTO job_outbox(id,kind,resource,available_at) VALUES($1,$2,$3,$4)",
    [job.id, job.kind, job.resource, job.after],
  );
}
export async function relay(db: Pool, queue: JobQueue) {
  const outcome = await atomic(db, async (c) => {
    const job = (
      await c.query<Work>(
        'SELECT id,kind,resource,available_at AS "after" FROM job_outbox WHERE retry_at <= now() ORDER BY available_at,id LIMIT 1 FOR UPDATE SKIP LOCKED',
      )
    ).rows[0];
    if (!job) return false;
    try {
      await queue.send(job);
    } catch (error) {
      // Keep the intent and its original schedule even if the acknowledgement was lost.
      await c.query(
        `UPDATE job_outbox SET
         retry_at = clock_timestamp() + make_interval(secs => least(300, 5 * (1 << retry_step))),
         retry_step = least(6, retry_step + 1)
         WHERE id=$1`,
        [job.id],
      );
      return { error };
    }
    await c.query("DELETE FROM job_outbox WHERE id=$1", [job.id]);
    return true;
  });
  if (typeof outcome === "object") throw outcome.error;
  return outcome;
}
