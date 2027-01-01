import type { Express, Request } from "express";
import type { Pool, PoolClient } from "pg";
import { z } from "zod";
import { scoped, calendar } from "./core";
import { Failure } from "./auth";
import {
  create,
  edit,
  detail,
  list,
  plant,
  query,
  statuses,
} from "../../packages/contracts";

const columns = `p.id,p.name,p.icon,p.description,p.version,p.interval_days AS "intervalDays",p.species_key AS "speciesKey",
 o.last_watered_on AS "lastWateredOn",o.next_due_on AS "nextDueOn",o.status,o.delta_days AS "deltaDays"`;
const from = `FROM plants p JOIN plant_overview($1::date) o ON p.id=o.plant_id WHERE p.garden_id IN (SELECT garden_id FROM memberships WHERE account_id=actor_id())`;
export async function summary(db: Pool | PoolClient, id: string, day: string) {
  const row = (
    await db.query(
      `SELECT ${columns},p.care_notes AS "careNotes" ${from} AND p.id=$2`,
      [day, id],
    )
  ).rows[0];
  if (!row) throw new Failure(404, "NOT_FOUND");
  return detail.parse(row);
}
export async function lock(c: PoolClient, id: string) {
  const row = (
    await c.query(
      "SELECT version FROM plants WHERE garden_id IN (SELECT garden_id FROM memberships WHERE account_id=actor_id()) AND id=$1 FOR UPDATE",
      [id],
    )
  ).rows[0];
  if (!row) throw new Failure(404, "NOT_FOUND");
  return row.version as number;
}
export function expected(req: Request) {
  return Number(
    z
      .string()
      .regex(/^[1-9]\d{0,9}$/)
      .parse(req.get("X-Plant-Version")),
  );
}
export function current(wanted: number, version: number) {
  if (wanted !== version) throw new Failure(409, "STALE_VERSION");
}
export function plants(app: Express, db: Pool, now = () => new Date()) {
  const route = "/api/v1/plants",
    item = route + "/:id";
  app.get(route, async (req, res) => {
    const { q, status } = z
      .strictObject({ q: query, status: z.enum(statuses).default("all") })
      .parse(req.query);
    const clock = calendar(now(), res.locals.zone);
    const result = await scoped(db, res.locals.actor, (c) =>
      c.query(
        `SELECT ${columns} ${from} AND strpos(lower(p.name),lower($2))>0 ORDER BY o.next_due_on,lower(p.name),p.id`,
        [clock.today, q],
      ),
    );
    const rows = result.rows.map((r) => plant.parse(r));
    const counts = { all: rows.length, today: 0, overdue: 0, upcoming: 0 };
    for (const row of rows) counts[row.status]++;
    res.json(
      list.parse({
        ...clock,
        counts,
        items: rows.filter((r) => status === "all" || r.status === status),
      }),
    );
  });
  app.post(route, async (req, res) => {
    const day = calendar(now(), res.locals.zone).today;
    const body = create
      .refine((b) => b.lastWateredOn <= day, { path: ["lastWateredOn"] })
      .parse(req.body);
    const data = await scoped(db, res.locals.actor, async (c) => {
      if (
        body.speciesKey &&
        !(
          await c.query("SELECT 1 FROM species WHERE key=$1", [body.speciesKey])
        ).rowCount
      )
        throw new Failure(400, "INVALID_INPUT");
      const id = (
        await c.query(
          "INSERT INTO plants(name,description,interval_days,icon,species_key,garden_id) VALUES($1,$2,$3,$4,$5,(SELECT garden_id FROM memberships WHERE account_id=actor_id())) RETURNING id",
          [
            body.name,
            body.description,
            body.intervalDays,
            body.icon,
            body.speciesKey,
          ],
        )
      ).rows[0].id;
      await c.query(
        "INSERT INTO waterings(plant_id,watered_on) VALUES($1,$2)",
        [id, body.lastWateredOn],
      );
      return summary(c, id, day);
    });
    res.status(201).json(plant.strip().parse(data));
  });
  app.get(item, async (req, res) => {
    res.json(
      await scoped(db, res.locals.actor, (c) =>
        summary(
          c,
          z.uuid().parse(req.params.id),
          calendar(now(), res.locals.zone).today,
        ),
      ),
    );
  });
  app.patch(item, async (req, res) => {
    const id = z.uuid().parse(req.params.id),
      body = edit.parse(req.body),
      want = expected(req);
    res.json(
      await scoped(db, res.locals.actor, async (c) => {
        current(want, await lock(c, id));
        await c.query(
          `UPDATE plants SET name=$1,description=$2,icon=$3,interval_days=$4,care_notes=COALESCE($6,care_notes),version=version+1,updated_at=now()
 WHERE id=$5 AND (name,description,icon,interval_days,care_notes) IS DISTINCT FROM ($1,$2,$3,$4,COALESCE($6,care_notes))`,
          [
            body.name,
            body.description,
            body.icon,
            body.intervalDays,
            id,
            body.careNotes,
          ],
        );
        return summary(c, id, calendar(now(), res.locals.zone).today);
      }),
    );
  });
  app.delete(item, async (req, res) => {
    const id = z.uuid().parse(req.params.id),
      want = expected(req);
    await scoped(db, res.locals.actor, async (c) => {
      current(want, await lock(c, id));
      await c.query("DELETE FROM plants WHERE id=$1", [id]);
    });
    res.status(204).end();
  });
}
