import { test, expect } from "vitest";
import { safeTarget } from "../../packages/contracts";
test("A04 allow only local owner destinations", () => {
  for (const v of [
    "//example.com",
    "/login",
    "/wiki/%2f",
    "https://example.com",
    "/api",
    "/dashboard?x=1",
  ])
    expect(safeTarget(v)).toBe("/dashboard");
  expect(safeTarget("/wiki")).toBe("/wiki");
});
