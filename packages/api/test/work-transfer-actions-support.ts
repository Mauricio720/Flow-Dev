import { createPlanRunService } from "../src/infra/planRunComposition";
import { createReviewController } from "../src/infra/reviewComposition";
import { createTerminalController } from "../src/infra/terminalComposition";
import { createTasksRouter } from "../src/routers/tasks";
import { runRow, type PlanRunWorkerWorld } from "./plan-run-step-support";
import { silentLog } from "./plan-run-support";
import { caveatsRoundTwoWorld } from "./review-cycle-caveats-support";
import { cycleRow } from "./review-cycle-rounds-support";
import { HARNESS_NOW, workAuthorizationFor } from "./terminal-harness";
import { openInput } from "./terminal-support";
import { NOTEBOOK } from "./two-machines-support";

export async function resumeInNotebook(world: PlanRunWorkerWorld) {
  const service = createPlanRunService(world.setup.database, { env: world.harness.env, context: world.harness.context, tools: { has: async () => true }, hostId: NOTEBOOK, now: () => HARNESS_NOW, log: silentLog });
  await service.resume({ taskId: world.setup.taskId, actorId: world.setup.ownerId, revision: (await runRow(world)).revision });
}

export async function openItemInNotebook(world: PlanRunWorkerWorld, planItemId: string) {
  const { database, sessionId, ownerId } = world.setup;
  const terminal = createTerminalController(database, { hostId: NOTEBOOK, env: world.harness.env, context: world.harness.context, tools: { has: async () => true }, now: () => HARNESS_NOW, workAuthorization: workAuthorizationFor(world.setup).workAuthorization });
  const caller = createTasksRouter(undefined, undefined, { terminal }).createCaller({ principal: { userId: ownerId, sessionId }, requestId: "transfer-test" });
  await caller.terminal.open({ ...openInput(world.setup), purpose: { kind: "plan_item", planItemId } });
}

export async function requestInNotebook(world: Awaited<ReturnType<typeof caveatsRoundTwoWorld>>, action: "fix" | "retry") {
  const { database, project, taskId, ownerId, sessionId, repositoryAccess } = world.setup;
  const controller = createReviewController(database, { hostId: NOTEBOOK, repositories: repositoryAccess, authorization: workAuthorizationFor(world.setup).workAuthorization, env: world.harness.env, context: world.harness.context, tools: { has: async () => true }, now: world.worker.clock.now });
  const current = await cycleRow(world);
  await controller.request({ userId: ownerId, sessionId }, { projectId: project.id, taskId, cycleId: current.id, revision: current.revision, action });
}
