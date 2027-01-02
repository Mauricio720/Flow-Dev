import { afterEach, describe, expect, it } from "vitest";
import { applyMigration } from "./database";
import { closeTaskFixture, taskFixture } from "./task-api-support";

afterEach(closeTaskFixture);

describe("0080 application map migration", () => {
  it("preserves previous agent settings and accepts system_design only", async () => {
    const setup = await taskFixture();
    await applyMigration(setup.client, "0084_map_work_cycle_rollback");
    await setup.client`insert into project_agent_settings(project_id, agent, provider, model, effort) values (${setup.project.id}, 'issue_author', 'claude', 'sonnet', 'low'), (${setup.project.id}, 'skill_human', 'codex', 'gpt-6.1-sol', 'medium')`;
    await applyMigration(setup.client, "0082_task_map_links_rollback");
    await applyMigration(setup.client, "0080_application_map_rollback");
    await applyMigration(setup.client, "0080_application_map");
    await applyMigration(setup.client, "0082_task_map_links");
    const settings = await setup.client`select agent, provider, model, effort from project_agent_settings where project_id = ${setup.project.id} order by agent`;
    expect(settings).toEqual([{ agent: "issue_author", provider: "claude", model: "sonnet", effort: "low" }, { agent: "skill_human", provider: "codex", model: "gpt-6.1-sol", effort: "medium" }]);
    await expect(setup.client`insert into project_agent_settings(project_id, agent, provider, model, effort) values (${setup.project.id}, 'system_design', 'claude', 'sonnet', 'low')`).resolves.toBeDefined();
    await expect(setup.client`insert into project_agent_settings(project_id, agent, provider, model, effort) values (${setup.project.id}, 'unknown', 'claude', 'sonnet', 'low')`).rejects.toThrow();
  });

  it("rolls back all seven tables and only system_design settings, then reapplies", async () => {
    const setup = await taskFixture();
    await applyMigration(setup.client, "0084_map_work_cycle_rollback");
    await setup.client`insert into project_agent_settings(project_id, agent, provider, model, effort) values (${setup.project.id}, 'system_design', 'claude', 'sonnet', 'low'), (${setup.project.id}, 'issue_author', 'codex', 'gpt-6.1-sol', 'high')`;
    await applyMigration(setup.client, "0082_task_map_links_rollback");
    await applyMigration(setup.client, "0080_application_map_rollback");
    const rollback = await setup.client`select to_regclass('project_maps') as maps, to_regclass('map_entities') as entities, to_regclass('map_connections') as connections, to_regclass('map_positions') as positions, to_regclass('map_revisions') as revisions, to_regclass('map_chat_messages') as messages, to_regclass('map_chat_requests') as requests, (select count(*)::int from project_agent_settings where agent = 'system_design') as system_settings, (select count(*)::int from project_agent_settings where agent = 'issue_author') as issue_settings`;
    expect(rollback).toEqual([{ maps: null, entities: null, connections: null, positions: null, revisions: null, messages: null, requests: null, system_settings: 0, issue_settings: 1 }]);
    await applyMigration(setup.client, "0080_application_map");
    await applyMigration(setup.client, "0082_task_map_links");
    const reapplied = await setup.client`select to_regclass('map_chat_requests') as requests`;
    expect(reapplied).toEqual([{ requests: "map_chat_requests" }]);
  });

  it("deletes the complete map graph when its project is deleted", async () => {
    const setup = await taskFixture();
    await setup.client`insert into project_maps(project_id) values (${setup.project.id})`;
    const [map] = await setup.client`select id from project_maps where project_id = ${setup.project.id}`;
    const [entity] = await setup.client`insert into map_entities(map_id,type,name) values (${map.id},'backend','API') returning id`;
    const [child] = await setup.client`insert into map_entities(map_id,parent_id,type,name) values (${map.id},${entity.id},'worker','Worker') returning id`;
    const [request] = await setup.client`insert into map_chat_requests(map_id,user_id,request_key,host_id,context) values (${map.id},${setup.ownerId},'cascade-key','host','{}') returning id`;
    await setup.client`insert into map_connections(map_id,source_id,target_id,type) values (${map.id},${entity.id},${child.id},'calls')`;
    await setup.client`insert into map_positions(view,entity_id,x,y) values ('system_design',${entity.id},10,20)`;
    await setup.client`insert into map_revisions(map_id,number,item_kind,item_id,action,after,request_id) values (${map.id},1,'entity',${entity.id},'created','{}',${request.id})`;
    await setup.client`insert into map_chat_messages(map_id,user_id,sequence,role,content,request_id) values (${map.id},${setup.ownerId},1,'user','Create API',${request.id})`;
    await setup.client`delete from projects where id = ${setup.project.id}`;
    const counts = await setup.client`select (select count(*)::int from project_maps) as maps, (select count(*)::int from map_entities) as entities, (select count(*)::int from map_connections) as connections, (select count(*)::int from map_positions) as positions, (select count(*)::int from map_revisions) as revisions, (select count(*)::int from map_chat_messages) as messages, (select count(*)::int from map_chat_requests) as requests`;
    expect(counts).toEqual([{ maps: 0, entities: 0, connections: 0, positions: 0, revisions: 0, messages: 0, requests: 0 }]);
  });
});
