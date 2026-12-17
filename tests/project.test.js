import { describe, it } from "vitest";
import { cases } from "./cases.js";
describe("Runeterra: lógica del proyecto", () => {
  for (const [name, run] of cases) it(name, run);
});
