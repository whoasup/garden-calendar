import { type Pool } from "pg";
import { type Express } from "express";
import { readFileSync } from "node:fs";
import { atomic } from "./core";
import { directory, query } from "../../packages/contracts";
import { z } from "zod";
export async function seed(db: Pool) {
  const entries = directory.parse({
    items: JSON.parse(readFileSync("docs/species.json", "utf8")),
  }).items;
  if (
    !entries.length ||
    new Set(entries.map((x) => x.key)).size !== entries.length
  )
    throw Error("Check species keys");
  await atomic(db, async (c) => {
    for (const s of entries)
      await c.query(
        `INSERT INTO species(key,name_en,name_ru,latin_name,icon) VALUES($1,$2,$3,$4,$5)
 ON CONFLICT(key) DO UPDATE SET name_en=excluded.name_en,name_ru=excluded.name_ru,latin_name=excluded.latin_name,icon=excluded.icon`,
        [s.key, s.names.en, s.names.ru, s.latinName, s.icon],
      );
  });
}
export function catalog(app: Express, db: Pool) {
  app.get("/api/v1/species", async (req, res) => {
    const { q } = z.strictObject({ q: query }).parse(req.query);
    const { rows } = await db.query(
      `SELECT key,json_build_object('en',name_en,'ru',name_ru) names,latin_name AS "latinName",icon
 FROM species WHERE strpos(lower(name_en),lower($1))>0 OR strpos(lower(name_ru),lower($1))>0 OR strpos(lower(latin_name),lower($1))>0 ORDER BY key`,
      [q],
    );
    res.json(directory.parse({ items: rows }));
  });
}
