import { eq } from "drizzle-orm";
import { automationStartInputSchema } from "../src/schemas/automation";
import { createAutomationController } from "../src/infra/automationComposition";
import { DrizzleWorkMachineDao } from "../src/infra/database/dao/machines/drizzleWorkMachineDao";
import { machineIdentity } from "../src/infra/terminal/machineIdentity";
import { taskAutomations, taskReviewCycles } from "../src/infra/database/schema";
import { seedStoredPlan, seedTaskSet } from "./plan-support";
import { readySetup } from "./terminal-open-support";
import { HARNESS_NOW, workAuthorizationFor, type HarnessOptions } from "./terminal-harness";

export const HOME_MACHINE = machineIdentity();
export const AGENT = { agent: "claude" as const, model: "opus", effort: "max" };
export const TASK_IDS = ["task_01", "task_02", "task_03", "task_04"];
export const worldConfig = { roundLimit: 3, acceptCaveats: false, review: { reviewer: AGENT, fixes: { default: AGENT, byType: [] } }, qa: null, regression: { runner: AGENT, executor: AGENT }, publication: { choice: AGENT, baseBranch: "main" } };
type WorldOptions = HarnessOptions & { ids?: string[]; statuses?: Record<string, string>; items?: { taskIds: string[] }[] | null };

export async function automationWorld(options: WorldOptions = {}) {
  const world = await readySetup(options);
  await seedTaskSet(world, { ids: options.ids ?? TASK_IDS, statuses: options.statuses });
  if (options.items !== null) await seedStoredPlan(world, { items: options.items ?? [{ taskIds: ["task_01", "task_02"] }, { taskIds: ["task_03", "task_04"] }] });
  return { ...world, ...controllers(world, options) };
}

export function controllers(world: Awaited<ReturnType<typeof readySetup>>, options: HarnessOptions = {}) {
  const { workAuthorization } = workAuthorizationFor(world.setup);
  const missing = new Set(options.missingTools ?? []);
  const controllerOn = (hostId: string) => createAutomationController(world.setup.database, { hostId, env: world.harness.env, context: world.harness.context, tools: { has: async (binary) => !missing.has(binary) }, now: () => HARNESS_NOW, authorization: workAuthorization });
  const controller = controllerOn(HOME_MACHINE);
  const scope = { projectId: world.setup.project.id, taskId: world.setup.taskId };
  const actor = { userId: world.setup.ownerId, sessionId: world.setup.sessionId };
  const startInput = (overrides: Record<string, unknown> = {}) => automationStartInputSchema.parse({ ...scope, requestKey: crypto.randomUUID(), config: worldConfig, ...overrides });
  const start = (overrides: Record<string, unknown> = {}) => controller.start(actor, startInput(overrides));
  return { controller, controllerOn, scope, actor, startInput, start };
}

export type AutomationWorld = Awaited<ReturnType<typeof automationWorld>>;

export function automationRows(world: Pick<AutomationWorld, "setup">) {
  return world.setup.database.select().from(taskAutomations).where(eq(taskAutomations.taskId, world.setup.taskId));
}

export function bindMachine(world: Pick<AutomationWorld, "setup">, hostId = HOME_MACHINE) {
  return new DrizzleWorkMachineDao(world.setup.database).claim({ taskId: world.setup.taskId, hostId, actorId: world.setup.ownerId });
}

export async function seedCycle(world: Pick<AutomationWorld, "setup">, state: string) {
  await world.setup.database.insert(taskReviewCycles).values({ taskId: world.setup.taskId, projectId: world.setup.project.id, hostId: HOME_MACHINE, startedBy: world.setup.ownerId, requestKey: crypto.randomUUID(), reviewerAgent: "claude", reviewerModel: "opus", reviewerEffort: "max", executorAgent: "claude", executorModel: "opus", executorEffort: "max", tasksFolder: "docs/specs/login", partial: false, state });
}
