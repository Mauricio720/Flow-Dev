import { describe, expect, it } from "vitest";
import type { EditableItem, EditablePlan } from "./planContract";
import { placeOf } from "./planSelectionModel";

const OPUS_MAX = { agent: "claude", model: "opus", effort: "max" } as const;

const session = (key: string, taskIds: string[], patch: Partial<EditableItem> = {}): EditableItem => ({ key, id: key, taskIds, choice: OPUS_MAX, started: false, after: [], ...patch });
const planOf = (items: EditableItem[]): EditablePlan => ({ version: 3, items });

describe("planSelectionModel placeOf", () => {
  it("V-01g tells where each task is, whether its session was started, and that an unplanned task has no place", () => {
    const plan = planOf([session("S1", ["task_01"], { started: true }), session("S2", ["task_02"])]);
    expect(placeOf(plan, "task_01")).toEqual({ kind: "item", key: "S1", position: 1, started: true });
    expect(placeOf(plan, "task_02")).toEqual({ kind: "item", key: "S2", position: 2, started: false });
    expect(placeOf(plan, "task_04")).toEqual({ kind: "none" });
  });
});
