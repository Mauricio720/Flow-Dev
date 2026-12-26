import { describe, expect, it, vi } from "vitest";
import type { PlanRunRecord } from "../../database/dao/planRunDao";
import { storedItem, taskSetOf } from "../tasks-set/planFixture";
import type { TaskStatus } from "../tasks-set/taskSetTypes";
import { PausedPlanRunStep } from "./pausedPlanRunStep";

const RUN: PlanRunRecord = { id: "run-1", planId: "plan", taskId: "task", projectId: "project", hostId: "host", startedBy: "ana", state: "paused", pauseReason: "Nenhuma sessão pode começar.", pauseCode: "nothing_to_start", pausedBy: null, pausedByName: null, currentItemId: null, currentSessionId: null, resumeCount: 1, revision: 8, requestKey: "key" };
const WAITING_SESSION = { started: true, latestSession: { id: "session-1", status: "waiting" as const } };

type Scenario = { statuses: Record<string, TaskStatus>; working?: boolean; readable?: boolean; run?: PlanRunRecord };

const SESSION_ONE_PAUSE: PlanRunRecord = { ...RUN, pauseReason: "A Sessão 1 terminou com tarefas não concluídas: 01.", currentItemId: "s1", currentSessionId: "session-1", resumeCount: 0 };

function stepOf({ statuses, working = false, readable = true, run = RUN }: Scenario) {
  const set = taskSetOf({ ids: ["task_01", "task_02"], statuses });
  const plan = { id: "plan", version: 1, tasksFolder: set.folder, manifestVersion: set.manifestVersion, savedGraph: null, items: [storedItem({ id: "s1", taskIds: ["task_01"], ...WAITING_SESSION }), storedItem({ id: "s2", taskIds: ["task_02"], position: 2, ...WAITING_SESSION })] };
  const completer = { complete: vi.fn().mockResolvedValue(undefined) };
  const worker = { listPausedForHost: vi.fn().mockResolvedValue([run]), agentWorking: vi.fn().mockResolvedValue(working) };
  const guards = { inspect: vi.fn().mockResolvedValue(readable ? { plan, set } : null) };
  const runs = { transition: vi.fn().mockResolvedValue({ ...run, state: "running" }) };
  const log = { runResumed: vi.fn() };
  return { step: new PausedPlanRunStep({ worker, guards, completer, runs, log, hostId: "host" }), completer, runs };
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

  it("resumes a run paused by an unfinished session once that session finished its tasks", async () => {
    const { step, completer, runs } = stepOf({ statuses: { task_01: "completed", task_02: "pending" }, run: SESSION_ONE_PAUSE });
    await step.run();
    expect(completer.complete).not.toHaveBeenCalled();
    expect(runs.transition).toHaveBeenCalledWith({ runId: "run-1", revision: 8, next: { state: "running", pausedBy: null, pauseReason: null, pauseCode: null, currentItemId: null, currentSessionId: null, resumeCount: 1 } });
  });

  it("keeps a run paused by the operator, or one whose current session still has open tasks", async () => {
    const scenarios = [{ statuses: { task_01: "completed", task_02: "pending" } as const, run: { ...SESSION_ONE_PAUSE, pausedBy: "ana" } }, { statuses: { task_01: "in_progress", task_02: "pending" } as const, run: SESSION_ONE_PAUSE }];
    for (const scenario of scenarios) {
      const { step, runs } = stepOf(scenario);
      await step.run();
      expect(runs.transition).not.toHaveBeenCalled();
    }
  });
});
