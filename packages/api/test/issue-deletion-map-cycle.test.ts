import { afterEach, describe, expect, it } from "vitest";
import { purgeTaskRows } from "../src/infra/database/dao/issue-deletion/deletionPurge";
import { mapEntities, mapRevisions, projectMaps, taskOperations } from "../src/infra/database/schema";
import { closeTaskFixture, seedTask, taskFixture } from "./task-api-support";

afterEach(closeTaskFixture);

describe("issue deletion with map cycle data", () => {
  it("purges issue-owned map data and preserves map links and revisions", async () => {
    const setup = await taskFixture();
    await seedTask(setup);
    const [map] = await setup.database.insert(projectMaps).values({ projectId: setup.project.id }).returning();
    const [entity] = await setup.database.insert(mapEntities).values({ mapId: map!.id, type: "backend", name: "API" }).returning();
    const [link] = await setup.client`insert into task_map_links(task_id,map_id,entity_id,operation,intent,base_revision,created_by_user_id,updated_by_user_id) values (${setup.taskId},${map!.id},${entity!.id},'change','Atualizar API',0,${setup.ownerId},${setup.ownerId}) returning id`;
    const [reconciliation] = await setup.client`insert into task_map_reconciliations(task_id,project_id,code_tree,revision_from) values (${setup.taskId},${setup.project.id},'tree-a',0) returning id`;
    await setup.client`insert into task_map_proposals(reconciliation_id,link_id,operations,item_versions) values (${reconciliation.id},${link.id},'[]','{}')`;
    await setup.client`insert into task_map_proposal_runs(reconciliation_id,request,host_id,agent,model) values (${reconciliation.id},'propose','host','codex','gpt-6.1-sol')`;
    const [context] = await setup.client`insert into task_map_contexts(task_id,number,content_hash,content) values (${setup.taskId},1,${"c".repeat(64)},'context') returning id`;
    await setup.database.insert(taskOperations).values({ id: setup.proposalId, taskId: setup.taskId, kind: "generate", state: "succeeded", initiatedSessionId: setup.sessionId, baseTaskVersion: 7 });
    await setup.client`insert into task_map_context_deliveries(context_id,operation_id) values (${context.id},${setup.proposalId})`;
    const [revision] = await setup.database.insert(mapRevisions).values({ mapId: map!.id, number: 1, itemKind: "entity", itemId: entity!.id, action: "created", after: { name: "API" }, taskId: setup.taskId }).returning();
    await purgeTaskRows(setup.database, setup.taskId);
    const counts = await setup.client`select (select count(*)::int from task_map_links) as links, (select count(*)::int from task_map_contexts) as contexts, (select count(*)::int from task_map_context_deliveries) as deliveries, (select count(*)::int from task_map_reconciliations) as reconciliations, (select count(*)::int from task_map_proposal_runs) as runs, (select count(*)::int from task_map_proposals) as proposals, (select count(*)::int from map_entities where id = ${entity!.id}) as entities, (select task_id from map_revisions where id = ${revision!.id}) as revision_task`;
    expect(counts).toEqual([{ links: 0, contexts: 0, deliveries: 0, reconciliations: 0, runs: 0, proposals: 0, entities: 1, revision_task: null }]);
  });
});
