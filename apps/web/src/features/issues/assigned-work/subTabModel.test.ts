import { describe, expect, it } from "vitest";
import { qaCycleOf, qaRoundOf } from "@/test/qa";
import { cycleOf, roundOf } from "@/test/review";
import { PLANNING_FLOW_SUB_TAB_ID, qaSubTab, reviewSubTab } from "./subTabModel";
import { SUB_TAB_LABELS } from "./stageBarCopy";

describe("reviewSubTab", () => {
  it("V-07b opens on Rodadas when the cycle is final and a round has a report", () => {
    expect(reviewSubTab(cycleOf({ state: "approved", rounds: [roundOf(1)] }))).toBe("rounds");
    expect(reviewSubTab(cycleOf({ state: "stopped", rounds: [roundOf(1, { reportPath: null }), roundOf(2)] }))).toBe("rounds");
  });

  it("V-07b opens on Andamento while the cycle runs, without a cycle, or when no round has a report", () => {
    expect(reviewSubTab(cycleOf({ state: "reviewing", rounds: [roundOf(1)] }))).toBe("progress");
    expect(reviewSubTab(null)).toBe("progress");
    expect(reviewSubTab(cycleOf({ state: "approved", rounds: [roundOf(1, { reportPath: null })] }))).toBe("progress");
    expect(reviewSubTab(cycleOf({ state: "approved", rounds: [] }))).toBe("progress");
  });
});

describe("qaSubTab", () => {
  it("V-07c opens on Rodadas when a round has both report and verdict", () => {
    expect(qaSubTab(qaCycleOf({ rounds: [qaRoundOf(1)] }))).toBe("rounds");
  });

  it("V-07c opens on Plano de QA without a cycle, without rounds, or when the round lacks report or verdict", () => {
    expect(qaSubTab(null)).toBe("qa-plan");
    expect(qaSubTab(qaCycleOf({ rounds: [] }))).toBe("qa-plan");
    expect(qaSubTab(qaCycleOf({ rounds: [qaRoundOf(1, { verdict: null })] }))).toBe("qa-plan");
    expect(qaSubTab(qaCycleOf({ rounds: [qaRoundOf(1, { reportPath: null })] }))).toBe("qa-plan");
  });

  it("V-10a never opens on Bugs by default", () => {
    const defaults = [null, qaCycleOf(), qaCycleOf({ state: "approved", rounds: [qaRoundOf(1, { verdict: "approved" })] })].map(qaSubTab);
    expect(defaults).toEqual(["qa-plan", "qa-plan", "rounds"]);
  });
});

describe("planning sub-tab", () => {
  it("V-07d always follows Decisão", () => {
    expect(PLANNING_FLOW_SUB_TAB_ID).toBe("decision");
    expect(SUB_TAB_LABELS.decision).toBe("Decisão");
  });
});
