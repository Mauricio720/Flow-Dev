import { afterEach, describe, expect, it } from "vitest";
import { purgeTaskRows } from "../src/infra/database/dao/issue-deletion/deletionPurge";
import { closeTaskFixture, seedTask, taskFixture } from "./task-api-support";

afterEach(closeTaskFixture);

describe("issue deletion with map links", () => {
  it("deletes task links while preserving the linked map entity", async () => {
    const setup = await taskFixture();
    await seedTask(setup);
    const [map] = await setup.client`insert into project_maps(project_id) values (${setup.project.id}) returning id`;
    const [entity] = await setup.client`insert into map_entities(map_id,type,name) values (${map.id},'backend','API') returning id`;
    await setup.client`insert into task_map_links(task_id,map_id,entity_id,operation,intent,base_revision,created_by_user_id,updated_by_user_id) values (${setup.taskId},${map.id},${entity.id},'change','Atualizar API',0,${setup.ownerId},${setup.ownerId})`;
    await purgeTaskRows(setup.database, setup.taskId);
    const [counts] = await setup.client`select (select count(*)::int from task_map_links where task_id = ${setup.taskId}) as links, (select count(*)::int from map_entities where id = ${entity.id}) as entities`;
    expect(counts).toEqual({ links: 0, entities: 1 });
  });
});
