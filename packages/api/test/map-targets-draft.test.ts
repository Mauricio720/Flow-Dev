import { afterEach, describe, expect, it } from "vitest";
import { renderIssueBody } from "../src/application/services/tasks/draftRules";
import { foreignProject } from "./map-foreign-project-support";
import { closeTaskFixture, draft, seedTask, taskFixture } from "./task-api-support";

afterEach(closeTaskFixture);

const linkedTarget = (itemId: string, overrides: Record<string, unknown> = {}) => ({ kind: "entity", itemId, operation: "change", intent: "Atualizar API", name: "Nome forjado", type: "queue", baseRevision: 999, ...overrides });
const saveInput = (setup: Awaited<ReturnType<typeof taskFixture>>, patch: Record<string, unknown> = {}) => ({ projectId: setup.project.id, taskId: setup.taskId, requestKey: crypto.randomUUID(), expectedVersion: 7, baseRevisionId: setup.revisionId, evidenceBindings: [], draft: { ...draft, ...patch } });

async function mapWithEntity(setup: Awaited<ReturnType<typeof taskFixture>>, removed = false) {
  const [map] = await setup.client`insert into project_maps(project_id,revision_number) values (${setup.project.id},14) returning id`;
  const [entity] = await setup.client`insert into map_entities(map_id,type,name,removed_at) values (${map.id},'backend','API',case when ${removed} then now() else null end) returning id`;
  return { map, entity };
}

describe("save draft map targets", () => {
  it("replaces forged metadata with values from the map", async () => {
    const setup = await taskFixture();
    await seedTask(setup);
    const { entity } = await mapWithEntity(setup);
    const saved = await setup.caller.saveDraft(saveInput(setup, { mapTargets: [linkedTarget(entity.id)] }));
    expect(saved.canonicalDraft).toMatchObject({ mapTargets: [{ name: "API", type: "backend", baseRevision: 14 }] });
  });

  it("saves a connection with endpoint names used in the published section", async () => {
    const setup = await taskFixture();
    await seedTask(setup);
    const { map, entity } = await mapWithEntity(setup);
    const [database] = await setup.client`insert into map_entities(map_id,type,name) values (${map.id},'database','Banco') returning id`;
    const [connection] = await setup.client`insert into map_connections(map_id,source_id,target_id,type) values (${map.id},${entity.id},${database.id},'reads') returning id`;
    const saved = await setup.caller.saveDraft(saveInput(setup, { mapTargets: [linkedTarget(connection.id, { kind: "connection" })] }));
    expect(saved.canonicalDraft.mapTargets[0]).toMatchObject({ name: "API → Banco", type: "reads" });
    expect(renderIssueBody(saved.canonicalDraft)).toContain("`API → Banco`");
  });

  it("rejects foreign, removed new, and invented targets without changing the revision", async () => {
    const setup = await taskFixture();
    await seedTask(setup);
    const { entity } = await mapWithEntity(setup, true);
    for (const itemId of [entity.id, "00000000-0000-4000-8000-000000000099"]) await expect(setup.caller.saveDraft(saveInput(setup, { mapTargets: [linkedTarget(itemId)] }))).rejects.toMatchObject({ cause: { reason: "map_target_invalid" } });
    await expect(setup.caller.saveDraft(saveInput(setup, { mapTargets: [{ kind: "new_entity", proposalId: crypto.randomUUID(), intent: "Criar", name: "Falso", type: "queue", parentId: null, technology: null, responsibility: null }] }))).rejects.toMatchObject({ cause: { reason: "map_target_invalid" } });
    expect((await setup.taskDao.currentRevision(setup.taskId))?.id).toBe(setup.revisionId);
  });

  it("V-03b rejects real items of another project and keeps the revision", async () => {
    const setup = await taskFixture();
    await seedTask(setup);
    await mapWithEntity(setup);
    const other = await foreignProject(setup);
    for (const target of [linkedTarget(other.entity.id), linkedTarget(other.connection.id, { kind: "connection" })]) await expect(setup.caller.saveDraft(saveInput(setup, { mapTargets: [target] }))).rejects.toMatchObject({ code: "BAD_REQUEST", cause: { reason: "map_target_invalid" } });
    expect(await setup.client`select id from task_draft_revisions where task_id = ${setup.taskId}`).toEqual([{ id: setup.revisionId }]);
    expect(await setup.client`select version, current_revision_id from tasks where id = ${setup.taskId}`).toEqual([{ version: 7, current_revision_id: setup.revisionId }]);
  });

  it("V-03f saves a new revision without the removed target and marks mapTargets as edited", async () => {
    const setup = await taskFixture();
    const { map, entity } = await mapWithEntity(setup);
    const [database] = await setup.client`insert into map_entities(map_id,type,name) values (${map.id},'database','Banco') returning id`;
    const kept = linkedTarget(entity.id, { name: "API", type: "backend", baseRevision: 4 });
    await seedTask(setup, { canonicalDraft: { ...draft, mapTargets: [kept, linkedTarget(database.id, { name: "Banco", type: "database", baseRevision: 4 })] } });
    const saved = await setup.caller.saveDraft(saveInput(setup, { mapTargets: [kept] }));
    expect(saved.revisionNumber).toBe(8);
    expect(saved.canonicalDraft.mapTargets).toEqual([kept]);
    expect(saved.manuallyEditedPaths).toEqual(["mapTargets"]);
    const emptied = await setup.caller.saveDraft({ ...saveInput(setup, { mapTargets: [] }), expectedVersion: 8, baseRevisionId: saved.id });
    expect(emptied.canonicalDraft.mapTargets).toEqual([]);
    expect(emptied.manuallyEditedPaths).toEqual(["mapTargets"]);
  });

  it("preserves existing snapshot metadata, even when the item is now removed", async () => {
    const setup = await taskFixture();
    const { entity } = await mapWithEntity(setup, true);
    const existing = { ...draft, mapTargets: [linkedTarget(entity.id, { name: "API base", type: "backend", baseRevision: 4 })] };
    await seedTask(setup, { canonicalDraft: existing });
    const saved = await setup.caller.saveDraft(saveInput(setup, { mapTargets: [linkedTarget(entity.id, { operation: "remove", intent: "Remover API" })] }));
    expect(saved.canonicalDraft).toMatchObject({ mapTargets: [{ name: "API base", type: "backend", baseRevision: 4, operation: "remove", intent: "Remover API" }] });
  });

  it("rejects more than 20 saved targets without changing the revision", async () => {
    const setup = await taskFixture();
    await seedTask(setup);
    const targets = Array.from({ length: 21 }, () => linkedTarget(crypto.randomUUID()));
    await expect(setup.caller.saveDraft(saveInput(setup, { mapTargets: targets }))).rejects.toMatchObject({ code: "BAD_REQUEST" });
    expect((await setup.taskDao.currentRevision(setup.taskId))?.id).toBe(setup.revisionId);
  });

  it("records mapTargets in the new revision when the selected targets change", async () => {
    const setup = await taskFixture();
    await seedTask(setup);
    const { entity } = await mapWithEntity(setup);
    const saved = await setup.caller.saveDraft(saveInput(setup, { mapTargets: [linkedTarget(entity.id)] }));
    expect(saved.revisionNumber).toBe(8);
    expect(saved.manuallyEditedPaths).toContain("mapTargets");
  });
});
