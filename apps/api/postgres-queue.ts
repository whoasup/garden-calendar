import { PgBoss } from "pg-boss";
import type { Work } from "./jobs";
const name = "garden-jobs";
export async function openQueue(
  connectionString: string,
  schema = "garden_jobs",
) {
  const boss = new PgBoss({ connectionString, schema, max: 3 });
  boss.on("error", () => console.error("Background queue unavailable"));
  try {
    await boss.start();
    await boss.createQueue(name, {
      retryLimit: 4,
      retryDelay: 5,
      retryBackoff: true,
    });
  } catch (error) {
    await boss.stop();
    throw error;
  }
  const read = (id: string) =>
    boss.getJobById<Pick<Work, "kind" | "resource">>(name, id);
  return {
    read,
    close: () => boss.stop(),
    async send({ id, kind, resource, after }: Work) {
      const result = await boss.send(
        name,
        { kind, resource },
        { id, startAfter: after },
      );
      if (result === id) return;
      const previous = await read(id);
      if (
        !previous ||
        previous.data.kind !== kind ||
        previous.data.resource !== resource ||
        previous.startAfter.getTime() !== after.getTime()
      )
        throw Error("Unconfirmed queue delivery");
    },
  };
}
