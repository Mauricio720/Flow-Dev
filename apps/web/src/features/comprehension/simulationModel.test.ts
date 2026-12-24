import { describe, expect, it } from "vitest";
import { simulationBlock } from "@/test/comprehension";
import { decideOutcome } from "./simulationModel";

const second = { id: "r2", when: [{ conditionId: "tasks", optionId: "pending" }], outcome: { title: "Segunda regra", detail: "Nunca vence.", unitIds: ["u3"] }, unitIds: ["u3"] };
const block = { ...simulationBlock, rules: [...simulationBlock.rules, second] };

describe("decideOutcome", () => {
  it("V-10d applies the first of two matching rules with its statements", () => {
    expect(decideOutcome(block, { tasks: "pending", request: "none" })).toMatchObject({ ruleId: "r1", outcome: { title: "A revisão é interrompida" }, unitIds: ["u2"] });
  });

  it("V-10e uses the fallback when no rule matches", () => {
    expect(decideOutcome(block, { tasks: "done", request: "partial" })).toEqual({ outcome: simulationBlock.fallback, ruleId: null, unitIds: ["u3"] });
  });
});
