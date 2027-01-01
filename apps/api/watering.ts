import type { Express } from "express";
import type { Pool } from "pg";
import { z } from "zod";
import { scoped, calendar } from "./core";
import { Failure } from "./auth";
import { current, expected, lock, summary } from "./plants";
import { logInput, correction, plant } from "../../packages/contracts";
const cols = 'id,watered_on AS "wateredOn",created_at AS "createdAt"';
export function watering(app: Express, db: Pool, now = () => new Date()) {
  const route = "/api/v1/plants/:id/waterings";
  app.get(route, async (req, res) => {
    const id = z.uuid().parse(req.params.id);
    const data = await scoped(db, res.locals.actor, (c) =>
      c.query(
        `SELECT p.version,w.id,w.watered_on AS "wateredOn",w.created_at AS "createdAt" FROM plants p JOIN waterings w ON p.id=w.plant_id WHERE p.id=$1 AND p.garden_id IN (SELECT garden_id FROM memberships WHERE account_id=actor_id()) ORDER BY w.watered_on DESC`,
        [id],
      ),
    );
    if (!data.rowCount) throw new Failure(404, "NOT_FOUND");
    res.json({
      version: data.rows[0].version,
      items: data.rows.map(({ id, wateredOn, createdAt }) => ({
        id,
        wateredOn,
        createdAt,
      })),
    });
  });
  for (const method of ["post", "patch", "delete"] as const) {
    app[method](
      method === "post" ? route : route + "/:eventId",
      async (req, res) => {
        const id = z.uuid().parse(req.params.id),
          want = expected(req);
        const answer = await scoped(db, res.locals.actor, async (c) => {
          const version = await lock(c, id),
            day = calendar(now(), res.locals.zone).today;
          const get = async () =>
            plant.strip().parse(await summary(c, id, day));
          const [last, previous] = (
            await c.query(
              `SELECT ${cols} FROM waterings WHERE plant_id=$1 ORDER BY watered_on DESC LIMIT 2`,
              [id],
            )
          ).rows;
          const bump = () =>
            c.query(
              "UPDATE plants SET version=version+1,updated_at=now() WHERE id=$1",
              [id],
            );
          if (method === "post") {
            const { mode, wateredOn } = logInput.parse(req.body);
            if (mode === "today" && wateredOn !== day)
              throw new Failure(409, "DAY_CHANGED");
            if (wateredOn === last.wateredOn)
              return { plant: await get(), event: last, created: false };
            current(want, version);
            if (wateredOn < last.wateredOn || wateredOn > day)
              throw new Failure(400, "INVALID_INPUT");
            const event = (
              await c.query(
                `INSERT INTO waterings(plant_id,watered_on) VALUES($1,$2) RETURNING ${cols}`,
                [id, wateredOn],
              )
            ).rows[0];
            await bump();
            return { plant: await get(), event, created: true };
          }
          current(want, version);
          const eventId = z.uuid().parse(req.params.eventId);
          if (eventId !== last.id) {
            if (
              !(
                await c.query(
                  "SELECT 1 FROM waterings WHERE plant_id=$1 AND id=$2",
                  [id, eventId],
                )
              ).rowCount
            )
              throw new Failure(404, "NOT_FOUND");
            throw new Failure(409, "NOT_LATEST");
          }
          if (method === "patch") {
            const { wateredOn } = correction.parse(req.body);
            if (
              wateredOn > day ||
              (previous && wateredOn <= previous.wateredOn)
            )
              throw new Failure(400, "INVALID_INPUT");
            if (wateredOn === last.wateredOn) return get();
            await c.query("UPDATE waterings SET watered_on=$1 WHERE id=$2", [
              wateredOn,
              eventId,
            ]);
          } else {
            if (!previous) throw new Failure(409, "LAST_REQUIRED");
            await c.query("DELETE FROM waterings WHERE id=$1", [eventId]);
          }
          await bump();
          return get();
        });
        res.json(answer);
      },
    );
  }
}
