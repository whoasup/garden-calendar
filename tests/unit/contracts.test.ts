import { test, expect } from "vitest";
import parser from "@apidevtools/swagger-parser";
import {
  plant,
  exportStatus,
  logResult,
  session,
  history,
  directory,
  detail,
  list,
} from "../../packages/contracts";
test("OpenAPI operations and response keys stay aligned", async () => {
  const spec = await parser.validate("docs/openapi.yaml");
  const schemas = (
    "components" in spec ? spec.components?.schemas : undefined
  )!;
  for (const [name, contract] of Object.entries({
    Plant: plant,
    ExportStatus: exportStatus.unwrap(),
    LogResult: logResult,
    Session: session,
    History: history,
    SpeciesList: directory,
    PlantDetails: detail,
    PlantList: list,
  })) {
    const schema = schemas[name];
    if (!("properties" in schema)) throw Error(name);
    expect(Object.keys(contract.shape).sort()).toEqual(
      Object.keys(schema.properties!).sort(),
    );
  }
  expect(
    Object.values(spec.paths!).flatMap((v) => Object.keys(v!)).length,
  ).toBe(39);
  const valid = {
    id: "1689462c-f6b0-4a1c-9192-d5bafa6b7aa6",
    name: "A",
    icon: "leaf",
    description: "",
    version: 1,
    intervalDays: 1,
    speciesKey: null,
    lastWateredOn: "2026-03-10",
    nextDueOn: "2026-03-11",
    deltaDays: 0,
    status: "today",
  };
  expect(plant.safeParse(valid).success).toBe(true);
  expect(
    plant.safeParse({ ...valid, lastWateredOn: "2026-03-10T00:00:00Z" })
      .success,
  ).toBe(false);
});
