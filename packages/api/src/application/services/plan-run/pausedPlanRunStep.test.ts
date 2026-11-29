import { describe, expect, it, vi } from "vitest";
import type { PlanRunRecord } from "../../database/dao/planRunDao";
import { storedItem, taskSetOf } from "../tasks-set/planFixture";
import type { TaskStatus } from "../tasks-set/taskSetTypes";
import { PausedPlanRunStep } from "./pausedPlanRunStep";

const RUN: PlanRunRecord = { id: "run-1", planId: "plan", taskId: "task", projectId: "project", hostId: "host", startedBy: "ana", state: "paused", pauseReason: "Nenhuma sessão pode começar.", pausedBy: null, pausedByName: null, currentItemId: null, currentSessionId: null, resumeCount: 1, revision: 8, requestKey: "key" };
const WAITING_SESSION = { started: true, latestSession: { id: "session-1", status: "waiting" as const } };

type Scenario = { statuses: Record<string, TaskStatus>; working?: boolean; readable?: boolean };

function stepOf({ statuses, working = false, readable = true }: Scenario) {
  const set = taskSetOf({ ids: ["task_01", "task_02"], statuses });
  const plan = { id: "plan", version: 1, tasksFolder: set.folder, manifestVersion: set.manifestVersion, savedGraph: null, items: [storedItem({ id: "s1", taskIds: ["task_01"], ...WAITING_SESSION }), storedItem({ id: "s2", taskIds: ["task_02"], position: 2, ...WAITING_SESSION })] };
  const completer = { complete: vi.fn().mockResolvedValue(undefined) };
  const worker = { listPausedForHost: vi.fn().mockResolvedValue([RUN]), agentWorking: vi.fn().mockResolvedValue(working) };
  const guards = { inspect: vi.fn().mockResolvedValue(readable ? { plan, set } : null) };
  return { step: new PausedPlanRunStep({ worker, guards, completer, hostId: "host" }), completer };
}

describe("PausedPlanRunStep", () => {
  it("completes a paused run once a session left open finished every task of the plan", async () => {
    const { step, completer } = stepOf({ statuses: { task_01: "completed", task_02: "completed" } });
    await step.run();
    expect(completer.complete).toHaveBeenCalledWith(RUN);
  });

  it("keeps the run paused while a task of the plan is still open", async () => {
    const { step, completer } = stepOf({ statuses: { task_01: "completed", task_02: "in_progress" } });
    await step.run();
    expect(completer.complete).not.toHaveBeenCalled();
  });

  it("keeps the run paused while an agent of the feature is working or the plan cannot be read", async () => {
    const done = { task_01: "completed", task_02: "completed" } as const;
    for (const scenario of [{ statuses: done, working: true }, { statuses: done, readable: false }]) {
      const { step, completer } = stepOf(scenario);
      await step.run();
      expect(completer.complete).not.toHaveBeenCalled();
    }
  });
});
