import { test, expect } from "vitest";
import { calendar } from "../../apps/api/core";
test("Moscow day changes at 21 UTC", () => {
  expect(calendar(new Date("2026-03-18T20:59:59Z")).today).toBe("2026-03-18");
  expect(calendar(new Date("2026-03-18T21:00:00Z")).today).toBe("2026-03-19");
});
test("ID11.2 garden midnight follows the garden zone across DST", () => {
  expect(
    calendar(new Date("2026-03-29T00:30:00Z"), "Europe/Berlin").nextMidnight,
  ).toBe("2026-03-29T22:00:00.000Z");
  expect(
    calendar(new Date("2026-10-25T00:30:00Z"), "Europe/Berlin").nextMidnight,
  ).toBe("2026-10-25T23:00:00.000Z");
  expect(
    calendar(new Date("2026-01-01T04:15:00Z"), "America/New_York").today,
  ).toBe("2025-12-31");
});
