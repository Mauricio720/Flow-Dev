import { describe, expect, it } from "vitest";
import { executedStages, stageOfSession } from "./workTimeStages";

describe("stageOfSession", () => {
  it.each([
    ["generate_tasks", "tasks"], ["plan_item", "tasks"],
    ["review", "review"], ["review_execute", "review"], ["execution_review", "review"],
    ["qa", "qa"], ["qa_execute", "qa"], ["manual_test", "manual_test"],
    ["regression", "regression"], ["regression_execute", "regression"], ["publish", "publication"], ["map_reconciliation", "publication"],
  ] as const)("puts %s in %s", (purpose, stage) => {
    expect(stageOfSession({ purpose, route: "prd", switchedTo: null })).toBe(stage);
  });

  it.each([
    ["prd", null, "spec"], ["tech_spec", null, "spec"],
    ["direct_execution", null, "direct_execution"], ["prd", "direct_execution", "direct_execution"],
  ] as const)("puts the %s route switched to %s in %s", (route, switchedTo, stage) => {
    expect(stageOfSession({ purpose: "route", route, switchedTo })).toBe(stage);
  });
});

describe("executedStages", () => {
  it("adds repetitions and simultaneous sessions, orders the stages and leaves out what did not run", () => {
    const times = [{ stage: "publication", ms: 5 }, { stage: "qa", ms: 0 }, { stage: "tasks", ms: 30 }, { stage: "planning", ms: 1 }, { stage: "tasks", ms: 40 }] as const;
    expect(executedStages([...times])).toEqual([{ stage: "planning", ms: 1 }, { stage: "tasks", ms: 70 }, { stage: "publication", ms: 5 }]);
  });
});
