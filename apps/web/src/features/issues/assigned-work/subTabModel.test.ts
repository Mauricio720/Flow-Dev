import { describe, expect, it } from "vitest";
import { planItemOf, planOf } from "@/test/plan";
import { qaCycleOf, qaRoundOf } from "@/test/qa";
import { cycleOf, roundOf } from "@/test/review";
import { setOf, taskOf, viewOf } from "@/test/taskSet";
import { PLANNING_FLOW_SUB_TAB_ID, qaSubTab, reviewSubTab, tasksSubTab } from "./subTabModel";
import { SUB_TAB_LABELS } from "./stageBarCopy";

const PLAN_ITEM_ID = "00000000-0000-4000-8000-0000000000e1";
const READABLE_VIEW = viewOf(setOf([taskOf("01")]));
const PLAN_WITH_SESSION = planOf([planItemOf(PLAN_ITEM_ID, ["task_01"])]);

describe("tasksSubTab", () => {
  it("V-07a opens on the execution plan when the set is readable and the saved plan has a session", () => {
    expect(tasksSubTab(READABLE_VIEW, PLAN_WITH_SESSION)).toBe("plan");
  });

  it("V-07a opens on the task list without a set, with an unreadable set, or with a plan without sessions", () => {
    expect(tasksSubTab(viewOf(null), PLAN_WITH_SESSION)).toBe("tasks");
    expect(tasksSubTab(null, PLAN_WITH_SESSION)).toBe("tasks");
    expect(tasksSubTab(viewOf(setOf([taskOf("01")], { problem: "o grafo de tarefas está ausente" })), PLAN_WITH_SESSION)).toBe("tasks");
    expect(tasksSubTab(READABLE_VIEW, planOf([]))).toBe("tasks");
    expect(tasksSubTab(READABLE_VIEW, null)).toBe("tasks");
  });
});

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
