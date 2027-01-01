import { afterEach, expect, it } from "vitest";
import type { IssueAuthorGateway } from "../src/application/issue-author/issueAuthorGateway";
import { buildIssueAuthorPrompt } from "../src/infra/issue-author/issueAuthorPrompt";
import { TaskWorkerController } from "../src/controllers/taskWorkerController";
import { DrizzleWorkerOperationDao } from "../src/infra/database/dao/tasks/drizzleTaskOperationDao";
import { parseIssueAuthorOutput } from "../src/infra/issue-author/issueAuthorOutputSchema";
import { closeTaskFixture, draft, seedTask, taskFixture } from "./task-api-support";

afterEach(closeTaskFixture);

it("preserves saved target metadata and proposal IDs in a refinement after the map changes", async () => {
  const setup = await taskFixture();
  const [map] = await setup.client`insert into project_maps(project_id,revision_number) values (${setup.project.id},9) returning id`;
  const [entity] = await setup.client`insert into map_entities(map_id,type,name) values (${map.id},'database','Renomeada') returning id`;
  const target = { kind: "entity", itemId: entity.id, operation: "change", intent: "Atualizar", baseRevision: 3, name: "API", type: "backend" };
  const proposal = { kind: "new_entity", proposalId: crypto.randomUUID(), intent: "Criar", name: "Fila", type: "queue", parentId: null, technology: null, responsibility: null };
  await seedTask(setup, { canonicalDraft: { ...draft, mapTargets: [target, proposal] } });
  await setup.caller.send({ projectId: setup.project.id, taskId: setup.taskId, requestKey: crypto.randomUUID(), expectedVersion: 7, message: "Refinar contexto" });
  const author = { generate: async (input: Parameters<import("../src/application/issue-author/issueAuthorGateway").IssueAuthorGateway["generate"]>[0]) => {
    const result = parseIssueAuthorOutput({ status: "draft_ready", question: null, draft: { ...draft, mapTargets: [{ kind: "entity", alias: "e1", operation: "change", intent: "Atualizar" }], newMapEntities: [{ intent: "Criar", name: "Fila", type: "queue", parentAlias: null, technology: null, responsibility: null }] } });
    if (!result) throw new Error("invalid output");
    return { protocolVersion: 1 as const, operationId: input.operationId, executionId: input.executionId, result, activity: [] };
  } };
  await new TaskWorkerController(new DrizzleWorkerOperationDao(setup.database), author, "refinement-test").tick();
  const [revision] = await setup.client`select canonical_draft, revision_number from task_draft_revisions where task_id = ${setup.taskId} order by revision_number desc limit 1`;
  expect(revision.revision_number).toBe(8);
  expect(revision.canonical_draft.mapTargets).toEqual([target, proposal]);
});

type Input = Parameters<IssueAuthorGateway["generate"]>[0];

async function generate(setup: Awaited<ReturnType<typeof taskFixture>>, mapTargets: unknown[]) {
  let seen: Input | null = null;
  const author = { generate: async (input: Input) => {
    seen = input;
    const result = parseIssueAuthorOutput({ status: "draft_ready", question: null, draft: { ...draft, mapTargets, newMapEntities: [] } });
    if (!result) throw new Error("invalid output");
    return { protocolVersion: 1 as const, operationId: input.operationId, executionId: input.executionId, result, activity: [] };
  } };
  await new TaskWorkerController(new DrizzleWorkerOperationDao(setup.database), author, "origin-refinement-test").tick();
  return seen as unknown as Input;
}

it("V-02u does not restore an origin dropped by a refinement and keeps target IDs out of the prompt", async () => {
  const setup = await taskFixture();
  const [map] = await setup.client`insert into project_maps(project_id) values (${setup.project.id}) returning id`;
  const [api, database] = await setup.client`insert into map_entities(map_id,type,name,state) values (${map.id},'backend','API','identified'),(${map.id},'database','Banco','identified') returning id`;
  const [connection] = await setup.client`insert into map_connections(map_id,source_id,target_id,type) values (${map.id},${api.id},${database.id},'reads') returning id`;
  const started = await setup.caller.start({ projectId: setup.project.id, requestKey: crypto.randomUUID(), message: "Guardar cupom", mapOrigin: { kind: "entity", itemId: database.id } });
  const targets = [{ kind: "entity", alias: "e1", operation: "change", intent: "Retornar cupom" }, { kind: "connection", alias: "c1", operation: "investigate", intent: "Conferir leitura" }];
  await generate(setup, targets);
  const [task] = await setup.client`select version from tasks where id = ${started.taskId}`;
  await setup.caller.send({ projectId: setup.project.id, taskId: started.taskId, requestKey: crypto.randomUUID(), expectedVersion: task.version, message: "O banco não muda" });
  const prompt = buildIssueAuthorPrompt(await generate(setup, [targets[0]]));
  const sent = JSON.parse(prompt.split("\n").find((line) => line.startsWith("currentDraft: "))!.slice("currentDraft: ".length));
  expect(sent.mapTargets).toEqual([...targets, { kind: "entity", alias: "e2", operation: "change", intent: draft.title }]);
  const history = JSON.parse(prompt.split("\n").find((line) => line.startsWith("conversation: "))!.slice("conversation: ".length));
  expect(JSON.parse(history.find((message: { role: string }) => message.role === "assistant").content).mapTargets).toEqual(sent.mapTargets);
  for (const id of [api.id, database.id, connection.id]) expect(prompt).not.toContain(id);
  const [proposal] = await setup.client`select canonical_draft from task_draft_revisions where task_id = ${started.taskId} order by revision_number desc limit 1`;
  expect(proposal.canonical_draft.mapTargets.map((target: { itemId: string }) => target.itemId)).toEqual([api.id]);
});
