import { taskAutomations } from "../src/infra/database/schema";
import { seedTask, taskFixture } from "./task-api-support";

export const automationConfig = { roundLimit: 3, acceptCaveats: false, review: null, qa: null, regression: { runner: { agent: "codex", model: "gpt-5-codex", effort: "high" }, executor: { agent: "codex", model: "gpt-5-codex", effort: "high" } }, publication: { choice: { agent: "codex", model: "gpt-5-codex", effort: "high" }, baseBranch: "main" } };

export const planAutomationConfig = { ...automationConfig, review: { reviewer: automationConfig.regression.runner, fixes: { default: automationConfig.regression.executor, byType: [] } } };

export const readyWork = { planningApproved: true, workClosed: false, otherMachine: null, serviceRunning: true, pullRequestOpened: false, planProblem: null, criteria: "approved" as const, reviewerRecorded: true };
export const readyDeps = { readiness: { read: async () => readyWork }, checks: { validate: async () => {} } };

export async function automationSupport() {
  const setup = await taskFixture();
  await seedTask(setup);
  return { setup, close: async () => { await import("./task-api-support").then(({ closeTaskFixture }) => closeTaskFixture()); } };
}

export async function seedAutomation(setup: Awaited<ReturnType<typeof taskFixture>>, values: Record<string, unknown> = {}) {
  const defaults = { taskId: setup.taskId, projectId: setup.project.id, hostId: "host-test", startedBy: setup.ownerId, state: "running", stage: "review", config: automationConfig, stageRules: { roundLimit: 3, acceptCaveats: false }, requestKey: crypto.randomUUID() };
  const [row] = await setup.database.insert(taskAutomations).values({ ...defaults, ...values } as never).returning();
  return row!;
}
