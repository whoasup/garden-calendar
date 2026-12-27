import { test, expect } from "vitest";
import { create, addDays } from "../../packages/contracts";
import cases from "../../docs/calendar-cases.json";
test.each(cases)("calendar $lastWateredOn -> $nextDueOn", (c) =>
  expect(addDays(c.lastWateredOn, c.intervalDays)).toBe(c.nextDueOn),
);
test("P02 boundaries", () => {
  const data = {
    name: "🌵".repeat(80),
    description: "a".repeat(2000),
    intervalDays: 365,
    icon: "leaf",
    lastWateredOn: "2026-01-01",
  };
  expect(create.safeParse(data).success).toBe(true);
  for (const patch of [
    { name: " " },
    { name: "a".repeat(81) },
    { description: "a".repeat(2001) },
    { intervalDays: 0 },
    { intervalDays: 366 },
    { intervalDays: 1.5 },
    { lastWateredOn: "2026-02-29" },
    { icon: "svg" },
  ])
    expect(create.safeParse({ ...data, ...patch }).success).toBe(false);
});
