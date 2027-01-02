import { afterEach, describe, expect, it } from "vitest";
import { applyMigration } from "./database";
import { foreignProject } from "./map-foreign-project-support";
import { closeTaskFixture, seedTask, taskFixture } from "./task-api-support";

afterEach(closeTaskFixture);

type Row = { taskId?: string; mapId?: string; entityId?: string | null; connectionId?: string | null; operation?: string; intent?: string; baseRevision?: number };

async function linkWorld() {
  const setup = await taskFixture();
  await seedTask(setup);
  const [map] = await setup.client`insert into project_maps(project_id) values (${setup.project.id}) returning id`;
  const [api, database] = await setup.client`insert into map_entities(map_id,type,name) values (${map.id},'backend','API'),(${map.id},'database','Banco') returning id`;
  const [connection] = await setup.client`insert into map_connections(map_id,source_id,target_id,type) values (${map.id},${api.id},${database.id},'reads') returning id`;
  const insert = (row: Row) => {
    const value = { taskId: setup.taskId, mapId: map.id, entityId: null, connectionId: null, operation: "change", intent: "Atualizar", baseRevision: 0, ...row };
    return setup.client`insert into task_map_links(task_id,map_id,entity_id,connection_id,operation,intent,base_revision,created_by_user_id,updated_by_user_id) values (${value.taskId},${value.mapId},${value.entityId},${value.connectionId},${value.operation},${value.intent},${value.baseRevision},${setup.ownerId},${setup.ownerId})`;
  };
  return { setup, insert, apiId: api.id as string, databaseId: database.id as string, connectionId: connection.id as string };
}

const violates = (constraint: string) => ({ constraint_name: `task_map_links_${constraint}` });

describe("0082 task map link constraints", () => {
  it("V-13b refuses unknown operations, out of range intents and revisions, and zero or two items", async () => {
    const { insert, apiId, databaseId, connectionId } = await linkWorld();
    await expect(insert({ entityId: apiId, operation: "invalid" })).rejects.toMatchObject(violates("operation_check"));
    for (const intent of ["", "a".repeat(501)]) await expect(insert({ entityId: apiId, intent })).rejects.toMatchObject(violates("intent_check"));
    await expect(insert({ entityId: apiId, baseRevision: -1 })).rejects.toMatchObject(violates("base_revision_check"));
    await expect(insert({})).rejects.toMatchObject(violates("item_check"));
    await expect(insert({ entityId: apiId, connectionId })).rejects.toMatchObject(violates("item_check"));
    await insert({ entityId: apiId, intent: "a".repeat(500) });
    await insert({ entityId: databaseId, intent: "a" });
  });

  it("V-13c refuses a repeated entity or connection in one task and accepts it in another", async () => {
    const { setup, insert, apiId, connectionId } = await linkWorld();
    await insert({ entityId: apiId });
    await insert({ connectionId });
    await expect(insert({ entityId: apiId })).rejects.toMatchObject(violates("task_entity_unique"));
    await expect(insert({ connectionId })).rejects.toMatchObject(violates("task_connection_unique"));
    const [another] = await setup.client`insert into tasks(project_id,author_user_id,repository_id,repository_node_id) values (${setup.project.id},${setup.ownerId},'202','R_202') returning id`;
    await insert({ taskId: another.id, entityId: apiId });
    await insert({ taskId: another.id, connectionId });
    expect(await setup.client`select count(*)::int as total from task_map_links`).toEqual([{ total: 4 }]);
  });

  it("V-13d refuses an entity of one map under the map of another project", async () => {
    const { setup, insert, apiId } = await linkWorld();
    const other = await foreignProject(setup);
    await expect(insert({ mapId: other.mapId, entityId: apiId })).rejects.toMatchObject(violates("entity_fk"));
  });

  it("V-13e rolls back the table and both columns, keeps tasks and entities, and reapplies", async () => {
    const { setup, insert, apiId, databaseId } = await linkWorld();
    await insert({ entityId: apiId });
    await applyMigration(setup.client, "0084_map_work_cycle_rollback");
    await applyMigration(setup.client, "0082_task_map_links_rollback");
    const columns = () => setup.client`select column_name from information_schema.columns where table_name = 'tasks' and column_name in ('requires_map_target','map_origin') order by column_name`;
    expect(await setup.client`select to_regclass('task_map_links') as links`).toEqual([{ links: null }]);
    expect(await columns()).toEqual([]);
    expect(await setup.client`select id from tasks`).toEqual([{ id: setup.taskId }]);
    expect((await setup.client`select id from map_entities`).map((row) => row.id).sort()).toEqual([apiId, databaseId].sort());
    await applyMigration(setup.client, "0082_task_map_links");
    expect(await setup.client`select to_regclass('task_map_links')::text as links`).toEqual([{ links: "task_map_links" }]);
    expect(await columns()).toEqual([{ column_name: "map_origin" }, { column_name: "requires_map_target" }]);
  });
});
