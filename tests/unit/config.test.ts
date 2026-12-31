import { afterEach, test, expect, vi } from "vitest";
import { config } from "../../apps/api/core";

afterEach(() => vi.unstubAllEnvs());

test("F02.3 report invalid settings by name without their values", () => {
  vi.stubEnv("DATABASE_URL_FILE", undefined)
    .stubEnv("DATABASE_URL", "invalid-sensitive-value")
    .stubEnv("APP_TIME_ZONE", "UTC")
    .stubEnv("APP_ORIGIN", "https://garden.example.org");
  expect(() => config()).toThrow(
    /^Invalid configuration: DATABASE_URL, APP_TIME_ZONE$/,
  );
  vi.stubEnv("DATABASE_URL", undefined).stubEnv(
    "APP_TIME_ZONE",
    "Europe/Moscow",
  );
  expect(() => config()).toThrow(/^Invalid configuration: DATABASE_URL$/);
});

test("Production requires the exact HTTPS origin", () => {
  vi.stubEnv("NODE_ENV", "production")
    .stubEnv("DATABASE_URL_FILE", undefined)
    .stubEnv("DATABASE_URL", "postgresql://example.invalid/garden")
    .stubEnv("APP_TIME_ZONE", "Europe/Moscow");
  for (const bad of [
    "http://garden.example.org",
    "https://garden.example.org/path",
  ]) {
    vi.stubEnv("APP_ORIGIN", bad);
    expect(() => config()).toThrow("Invalid APP_ORIGIN");
  }
  vi.stubEnv("APP_ORIGIN", "https://garden.example.org");
  expect(config().APP_TIME_ZONE).toBe("Europe/Moscow");
});
