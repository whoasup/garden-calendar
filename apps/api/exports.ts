import { randomUUID } from "node:crypto";
import type { Express } from "express";
import type { Pool } from "pg";
import { z } from "zod";
import { exportStatus } from "../../packages/contracts";
import { atomic } from "./core";
import { Failure } from "./auth";
import { enqueue } from "./jobs";

export async function buildExport(db: Pool, id: string) {
  await atomic(db, async (c) => {
    const { rows } = await c.query(
      `SELECT account_id FROM personal_exports e JOIN owner o ON o.id=e.account_id WHERE e.id=$1 AND e.payload IS NULL AND o.state='active' FOR SHARE OF o FOR UPDATE OF e`,
      [id],
    );
    if (!rows.length) return;
    const actor = rows[0].account_id;
    await c.query("SELECT set_config('garden.actor',$1,true)", [actor]);
    // One statement gives all collections the same snapshot, including on READ COMMITTED.
    await c.query(
      `WITH owned AS (
 SELECT g.id,g.zone FROM gardens g JOIN memberships m ON m.garden_id=g.id WHERE m.account_id=$2
 AND NOT EXISTS (SELECT FROM memberships other WHERE other.garden_id=g.id AND other.account_id<>$2)
 ), items AS (
 SELECT id,garden_id,species_key,name,description,icon,interval_days,care_notes,created_at,updated_at FROM plants WHERE garden_id IN (SELECT id FROM owned)
 ), history AS (
 SELECT id,plant_id,watered_on,created_at FROM waterings WHERE plant_id IN (SELECT id FROM items)
 )
 UPDATE personal_exports e SET expires_at=now()+interval '24 hours',payload=jsonb_build_object(
 'version',1,'profile',jsonb_build_object('login',o.login,'joined',o.created_at,'settings',o.profile_settings),
 'preferences',o.preferences,
 'gardens',coalesce((SELECT jsonb_agg(g ORDER BY g.id) FROM owned g),'[]'),
 'plants',coalesce((SELECT jsonb_agg(p ORDER BY p.id) FROM items p),'[]'),
 'waterings',coalesce((SELECT jsonb_agg(w ORDER BY w.id) FROM history w),'[]')
 ) FROM owner o WHERE e.id=$1 AND o.id=$2 AND e.account_id=o.id`,
      [id, actor],
    );
  });
}

function csv(data: Record<string, unknown>) {
  const lines = ["version,collection,record,field,value"];
  function cell(value: unknown) {
    const text = String(value ?? "");
    return (
      '"' +
      (/^[\s\uFEFF]*[=+@-]/.test(text) ? "'" : "") +
      text.replaceAll('"', '""') +
      '"'
    );
  }
  function fields(
    section: string,
    index: number,
    path: string,
    value: unknown,
  ) {
    if (value && typeof value === "object") {
      for (const [key, child] of Object.entries(value))
        fields(section, index, path ? path + "." + key : key, child);
    } else
      lines.push(
        [data.version, section, index, path, value].map(cell).join(","),
      );
  }
  for (const [section, value] of Object.entries(data)) {
    if (section === "version") continue;
    (Array.isArray(value) ? value : [value]).forEach((row, i) =>
      fields(section, i, "", row),
    );
  }
  return "\uFEFF" + lines.join("\r\n") + "\r\n";
}
export function exportRoutes(app: Express, db: Pool) {
  const route = "/api/v1/exports";
  app.post(route, async (req, res) => {
    z.strictObject({}).parse(req.body);
    const actor = res.locals.actor;
    const id = await atomic(db, async (c) => {
      const owner = await c.query(
        "SELECT id FROM owner WHERE id=$1 AND state='active' FOR UPDATE",
        [actor],
      );
      if (!owner.rowCount) throw new Failure(403, "FORBIDDEN");
      const existing = await c.query(
        "SELECT id FROM personal_exports WHERE account_id=$1 AND payload IS NULL AND requested_at>now()-interval '30 minutes'",
        [actor],
      );
      if (existing.rowCount) return existing.rows[0].id;
      const id = randomUUID();
      await c.query("DELETE FROM personal_exports WHERE account_id=$1", [
        actor,
      ]);
      await c.query(
        "INSERT INTO personal_exports(id,account_id) VALUES($1,$2)",
        [id, actor],
      );
      await enqueue(c, { id, kind: "export", resource: id, after: new Date() });
      return id;
    });
    res
      .status(202)
      .json(exportStatus.parse({ id, status: "pending", expiresAt: null }));
  });
  app.get(route, async (_, res) => {
    const {
      rows: [row],
    } = await db.query(
      "SELECT id,expires_at FROM personal_exports WHERE account_id=$1 AND (expires_at>now() OR (expires_at IS NULL AND requested_at>now()-interval '30 minutes'))",
      [res.locals.actor],
    );
    res.json(
      exportStatus.parse(
        row
          ? {
              id: row.id,
              status: row.expires_at ? "ready" : "pending",
              expiresAt: row.expires_at?.toISOString() ?? null,
            }
          : null,
      ),
    );
  });
  app.get(route + "/:id/:format", async (req, res) => {
    const { id, format } = req.params;
    if (
      !z.uuid().safeParse(id).success ||
      (format !== "json" && format !== "csv")
    )
      throw new Failure(404, "NOT_FOUND");
    const {
      rows: [row],
    } = await db.query(
      "SELECT payload FROM personal_exports e JOIN owner o ON o.id=e.account_id WHERE e.id=$1 AND e.account_id=$2 AND e.expires_at>now() AND o.state='active'",
      [id, res.locals.actor],
    );
    if (!row) throw new Failure(404, "NOT_FOUND");
    res.attachment("garden-v1." + format);
    if (format === "csv") res.type("text/csv").send(csv(row.payload));
    else res.json(row.payload);
  });
}
