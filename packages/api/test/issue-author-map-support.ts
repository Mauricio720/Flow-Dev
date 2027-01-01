import { vi } from "vitest";
import type { GenerationEnvelope, IssueAuthorGateway } from "../src/application/issue-author/issueAuthorGateway";
import { TaskWorkerController } from "../src/controllers/taskWorkerController";
import { DrizzleWorkerOperationDao } from "../src/infra/database/dao/tasks/drizzleTaskOperationDao";
import type { taskFixture } from "./task-api-support";

export const draft = { title: "Atualizar API", context: "Contexto", objective: "Persistir cupom", constraints: [], relevantContext: [], productConsiderations: [], references: [], priorityPoints: null, labels: [], mapTargets: [] };

export async function startAndRun(setup: Awaited<ReturnType<typeof taskFixture>>, message: string, mapTargets: unknown[], mapOrigin?: { kind: "entity" | "connection"; itemId: string }) {
  await setup.caller.start({ projectId: setup.project.id, requestKey: crypto.randomUUID(), message, mapOrigin });
  const operations = new DrizzleWorkerOperationDao(setup.database);
  let generationInput: Parameters<IssueAuthorGateway["generate"]>[0] | null = null;
  const author: IssueAuthorGateway = { generate: vi.fn(async (input) => { generationInput = input; return { protocolVersion: 1, operationId: input.operationId, executionId: input.executionId, result: { status: "draft_ready", draft: { ...draft, mapTargets } }, activity: [] } as GenerationEnvelope; }) };
  await new TaskWorkerController(operations, author, "issue-author-map-test").tick();
  return { author, generationInput, revision: await setup.taskDao.currentRevision((await setup.client`select id from tasks`)[0]!.id) };
}
