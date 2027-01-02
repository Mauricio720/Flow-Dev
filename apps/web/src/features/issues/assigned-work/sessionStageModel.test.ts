import { describe, expect, it } from "vitest";
import { sessionOf } from "@/test/execution";
import { PLANNING_TAB_ID, PUBLICATION_TAB_ID, REVIEW_TAB_ID, SPEC_TAB_ID, TASKS_TAB_ID, type StageTab } from "./stageTabs";
import { GENERATE_PURPOSES, activeSessionTabIds, latestSessionOf, settledStageTabIds, withSessionAttention } from "./sessionStageModel";

const tab = (id: string): StageTab => ({ id, label: id, state: "current", panel: null, bar: { headline: id } });

describe("sessionStageModel", () => {
  it("picks the latest session of the given purposes", () => {
    const sessions = [sessionOf({ id: "a", purpose: "plan_item" }), sessionOf({ id: "b", purpose: "generate_tasks" }), sessionOf({ id: "c", purpose: "generate_tasks" })];
    expect(latestSessionOf(sessions, GENERATE_PURPOSES)?.id).toBe("b");
    expect(latestSessionOf([], GENERATE_PURPOSES)).toBeNull();
  });

  it("maps the active session to the tab of its stage and ignores ended ones", () => {
    expect(activeSessionTabIds([sessionOf({ status: "ended", purpose: "review" }), sessionOf({ status: "running", purpose: "route" })])).toEqual([PLANNING_TAB_ID]);
    expect(activeSessionTabIds([sessionOf({ status: "waiting", purpose: "generate_tasks" })])).toEqual([TASKS_TAB_ID, SPEC_TAB_ID]);
    expect(activeSessionTabIds([sessionOf({ status: "ended", purpose: "review" })])).toEqual([]);
    expect(activeSessionTabIds([sessionOf({ status: "running", purpose: "map_reconciliation" })])).toEqual([PUBLICATION_TAB_ID]);
  });

  it("marks as yours only the tab whose session waits for the operator", () => {
    const tabs = withSessionAttention([tab(PLANNING_TAB_ID), tab(TASKS_TAB_ID), tab(REVIEW_TAB_ID)], [sessionOf({ status: "asking", purpose: "review_execute" })]);
    expect(tabs.map((item) => item.state)).toEqual(["current", "current", "yours"]);
  });

  it("keeps a stage done once the next one exists, even with the route session waiting", () => {
    const sessions = [sessionOf({ status: "waiting", purpose: "route" })];
    const stages = [tab(PLANNING_TAB_ID), tab(SPEC_TAB_ID), tab(TASKS_TAB_ID)];
    const withSpec = withSessionAttention(stages, sessions, settledStageTabIds({ hasSpec: true, hasSet: false, sessions }));
    expect(withSpec.map((item) => item.state)).toEqual(["current", "current", "current"]);
    const generating = [sessionOf({ status: "running", purpose: "generate_tasks" }), ...sessions];
    const afterGenerate = withSessionAttention(stages, generating, settledStageTabIds({ hasSpec: true, hasSet: false, sessions: generating }));
    expect(afterGenerate.map((item) => item.state)).toEqual(["current", "current", "current"]);
  });

  it("keeps the tasks stage done when every task is completed, even with plan sessions left open", () => {
    const sessions = [sessionOf({ status: "waiting", purpose: "plan_item" }), sessionOf({ status: "interrupted", purpose: "generate_tasks" })];
    const done: StageTab = { ...tab(TASKS_TAB_ID), state: "done" };
    const settled = settledStageTabIds({ hasSpec: true, hasSet: true, tasksDone: true, sessions });
    expect(withSessionAttention([tab(SPEC_TAB_ID), done], sessions, settled).map((item) => item.state)).toEqual(["current", "done"]);
    const unsettled = settledStageTabIds({ hasSpec: true, hasSet: true, sessions });
    expect(withSessionAttention([done], sessions, unsettled).map((item) => item.state)).toEqual(["yours"]);
  });

  it("keeps the written spec done when its session stopped, and asks for you only while it has a question", () => {
    const stages = [tab(SPEC_TAB_ID)];
    const stateWith = (status: "interrupted" | "asking") => {
      const sessions = [sessionOf({ status, purpose: "route" })];
      return withSessionAttention(stages, sessions, settledStageTabIds({ hasSpec: true, hasSet: false, sessions }))[0]!.state;
    };
    expect(stateWith("interrupted")).toBe("current");
    expect(stateWith("asking")).toBe("yours");
  });
});
