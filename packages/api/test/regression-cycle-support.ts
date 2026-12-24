import { DrizzleReviewCycleDao } from "../src/infra/database/dao/review/drizzleReviewCycleDao";
import { workerWorld } from "./session-worker-support";
import { seedTaskSet } from "./plan-support";
import type { WorkerOverrides } from "../src/infra/sessionWorkerComposition";
import type { ScriptSource, ScriptStep } from "../src/infra/terminal/scriptedSessionSteps";

export async function regressionCycleWorkerWorld(script: ScriptSource, overrides: Partial<WorkerOverrides> = {}) {
  const world = await workerWorld({ script }, { tools: { has: async () => true }, ...overrides });
  await seedTaskSet(world, { ids: Array.from({ length: 7 }, (_value, index) => `task_${String(index + 1).padStart(2, "0")}`) });
  const cycle = await new DrizzleReviewCycleDao(world.setup.database).create({
    taskId: world.setup.taskId,
    projectId: world.setup.project.id,
    hostId: world.worker.hostId,
    startedBy: world.setup.ownerId,
    requestKey: crypto.randomUUID(),
    reviewer: { agent: "claude", model: "opus", effort: "max" },
    executor: { agent: "claude", model: "sonnet", effort: "high" },
    tasksFolder: "docs/specs/login",
    partial: false,
    basis: "tasks",
    criteriaId: null,
    kind: "regression",
    stepRole: "regression",
  });
  return { ...world, regressionCycle: cycle };
}
