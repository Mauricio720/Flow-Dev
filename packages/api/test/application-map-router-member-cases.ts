import { it } from "vitest";
import { expectAnswer, procedureWorld, PROCEDURES } from "./application-map-procedure-support";

it.each(PROCEDURES)("V-08a answers %s to a member who reads the project, on the real services", async (procedure) => {
  await expectAnswer(await procedureWorld("member", procedure), procedure);
});
