import { describe, expect, it } from "vitest";
import { taskOf } from "@/test/taskSet";
import { orderConflictTexts } from "./planConditionsModel";
import type { EditableItem, EditablePlan } from "./planContract";

const OPUS_MAX = { agent: "claude", model: "opus", effort: "max" } as const;
const TASKS = [taskOf("01"), taskOf("02", { dependsOn: ["task_01"] }), taskOf("03", { dependsOn: ["task_01", "task_02"] })];
const session = (key: string, taskIds: string[]): EditableItem => ({ key, taskIds, choice: OPUS_MAX, started: false, after: [] });
const conflicts = (...lists: string[][]) => {
  const plan: EditablePlan = { version: 1, items: lists.map((taskIds, index) => session(`s${index}`, taskIds)) };
  return plan.items.map((item) => orderConflictTexts(item, plan, TASKS));
};

describe("orderConflictTexts", () => {
  it("CA-10 names every dependency that sits in a later session, in the session of the task that depends on it", () => {
    expect(conflicts(["task_03"], ["task_02"], ["task_01"])).toEqual([
      ["A tarefa 03 depende da 01, que está numa sessão posterior.", "A tarefa 03 depende da 02, que está numa sessão posterior."],
      ["A tarefa 02 depende da 01, que está numa sessão posterior."],
      [],
    ]);
  });

  it("CA-10 says nothing when the dependency is earlier, in the same session or in no session", () => {
    expect(conflicts(["task_01"], ["task_02", "task_03"])).toEqual([[], []]);
    expect(conflicts(["task_02"])).toEqual([[]]);
  });
});
