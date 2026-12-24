import { eq } from "drizzle-orm";
import { readFile } from "node:fs/promises";
import { expect } from "vitest";
import { TaskWorkerController } from "../src/controllers/taskWorkerController";
import { createComprehensionWorkerPool } from "../src/infra/comprehensionWorkerComposition";
import { CodexIllustrationRunner } from "../src/infra/agents/codexIllustrationRunner";
import { DrizzleComprehensionDao } from "../src/infra/database/dao/comprehension/drizzleComprehensionDao";
import { DrizzleWorkerOperationDao } from "../src/infra/database/dao/tasks/drizzleTaskOperationDao";
import { comprehensionRequests, tasks } from "../src/infra/database/schema";
import { HOST_ID } from "./comprehension-service-support";
import { agentEnv, providerRunner } from "./comprehension-worker-support";
import { FAKE_CLI } from "./fixtures/agents/fakeCliPath";
import { plannerFor } from "./planning-provider-fixture";
import { publishedTask, readPlanning, startPlanning } from "./planning-support";

export const started = (pidFile: string) => expect.poll(() => readFile(pidFile, "utf8").catch(() => ""), { timeout: 5000 }).toContain("pid");

export async function queuedWork() {
  const setup = await publishedTask();
  await startPlanning(setup);
  const authored = await setup.caller.start({ projectId: setup.project.id, requestKey: crypto.randomUUID(), message: "Corrigir total" });
  const dao = new DrizzleComprehensionDao(setup.database);
  const text = await dao.enqueueText({ projectId: setup.project.id, profile: "skill", sourceHash: "c".repeat(64), contractVersion: 1, files: [{ path: "SKILL.md", text: "Sempre rode os testes." }], unread: [], sourceType: "project-guide", sourceRef: "cmVm", hostId: HOST_ID, requestedBy: setup.ownerId });
  const textState = async () => (await setup.database.select().from(comprehensionRequests).where(eq(comprehensionRequests.id, text.id)))[0]!.state;
  const served = async () => {
    const [task] = await setup.database.select().from(tasks).where(eq(tasks.id, authored.taskId));
    return [task!.status, (await readPlanning(setup))!.status];
  };
  return { setup, textState, served };
}

export function taskPool(work: Awaited<ReturnType<typeof queuedWork>>) {
  const author = { generate: async (input: { operationId: string; executionId: string }) => ({ protocolVersion: 1 as const, operationId: input.operationId, executionId: input.executionId, result: { status: "needs_clarification" as const, question: "Qual fluxo?" }, activity: [] }) };
  return new TaskWorkerController(new DrizzleWorkerOperationDao(work.setup.database), author, "worker", undefined, plannerFor(work.setup, undefined).worker);
}

export function comprehensionPool(work: Awaited<ReturnType<typeof queuedWork>>, home: string) {
  const illustrations = new CodexIllustrationRunner({ bin: FAKE_CLI, env: agentEnv(home) });
  return createComprehensionWorkerPool({ database: work.setup.database, runner: providerRunner(home), illustrations, hostId: HOST_ID, pollMs: 20 });
}
