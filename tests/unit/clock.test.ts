import { test, expect } from "vitest";
import { calendar } from "../../apps/api/core";
test("Moscow day changes at 21 UTC", () => {
  expect(calendar(new Date("2026-03-18T20:59:59Z")).today).toBe("2026-03-18");
  expect(calendar(new Date("2026-03-18T21:00:00Z")).today).toBe("2026-03-19");
});
