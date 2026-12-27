import { test, expect } from "vitest";
import { pool } from "../../apps/api/core";
import { seed } from "../../apps/api/catalog";
test("C01 bilingual seed and literal matching", async () => {
  if (!process.env.DATABASE_URL?.endsWith("/garden_test"))
    throw Error("Isolated database only");
  const db = pool();
  await seed(db);
  await seed(db);
  for (const [name, n] of [
    ["ФИКУС", 3],
    ["elastica", 1],
    ["Rubber plant", 1],
    ["%", 0],
    ["_", 0],
    ["", 16],
  ]) {
    const r = await db.query(
      "SELECT key FROM species WHERE strpos(lower(name_en||' '||name_ru||' '||latin_name),lower($1))>0",
      [name],
    );
    expect(r.rowCount).toBe(n);
  }
  await db.end();
});
