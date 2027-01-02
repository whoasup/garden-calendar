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
export function relay(db: Pool, queue: JobQueue) {
  return atomic(db, async (c) => {
    const job = (
      await c.query<Work>(
        'SELECT id,kind,resource,available_at AS "after" FROM job_outbox ORDER BY available_at,id LIMIT 1 FOR UPDATE SKIP LOCKED',
      )
    ).rows[0];
    if (!job) return false;
    await queue.send(job);
    await c.query("DELETE FROM job_outbox WHERE id=$1", [job.id]);
    return true;
  });
}
