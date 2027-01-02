import { readFileSync } from "node:fs";
import { IntlMessageFormat } from "intl-messageformat";
import assert from "node:assert/strict";
const entries = (l) =>
  Object.fromEntries(
    Object.entries(
      JSON.parse(readFileSync("docs/messages/" + l + ".json")),
    ).flatMap(([ns, values]) =>
      Object.entries(values).map(([k, v]) => [ns + "." + k, v]),
    ),
  );
const en = entries("en"),
  ru = entries("ru");
assert.deepEqual(Object.keys(en).sort(), Object.keys(ru).sort());
const args = (s) =>
  [...s.matchAll(/\{([a-zA-Z]+)[},]/g)].map((m) => m[1]).sort();
for (const k of Object.keys(en)) {
  assert.deepEqual(args(en[k]), args(ru[k]));
  for (const l of ["en", "ru"]) {
    const template = l === "en" ? en[k] : ru[k];
    if (template.includes(", plural,"))
      for (const c of new Intl.PluralRules(l).resolvedOptions()
        .pluralCategories)
        assert(template.includes(c + " {"));
    const msg = new IntlMessageFormat(template, l);
    for (const days of [1, 2, 5, 11, 21, 22, 25, 101])
      assert.ok(
        msg.format({
          days,
          format: "JSON",
          name: "Plant",
          action: "Approve",
          count: 2,
          login: "alice",
          seconds: 15,
          date: "2026-03-17",
          theme: "Latte",
        }),
      );
  }
}
console.log("Both languages passed", Object.keys(en).length);
