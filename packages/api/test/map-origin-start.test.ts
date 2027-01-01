import { afterEach, describe, expect, it } from "vitest";
import { foreignProject } from "./map-foreign-project-support";
import { closeTaskFixture, taskFixture } from "./task-api-support";

afterEach(closeTaskFixture);

describe("task map origin on start", () => {
  it("stores entity origin, operation, base revision, and target requirement", async () => {
    const setup = await taskFixture();
    const [map] = await setup.client`insert into project_maps(project_id,revision_number) values (${setup.project.id},7) returning id`;
    const [entity] = await setup.client`insert into map_entities(map_id,type,name,state) values (${map.id},'backend','Pedidos','identified') returning id`;
    const started = await setup.caller.start({ projectId: setup.project.id, requestKey: "00000000-0000-4000-8000-000000000081", message: "Ajustar pedidos", mapOrigin: { kind: "entity", itemId: entity.id } });
    const task = await setup.taskDao.findScoped(setup.project.id, started.taskId);
    expect(task).toMatchObject({ requiresMapTarget: true, mapOrigin: { kind: "entity", itemId: entity.id, operation: "change", baseRevision: 7 } });
    await expect(setup.caller.byId({ projectId: setup.project.id, taskId: started.taskId })).resolves.toMatchObject({ requiresMapTarget: true });
  });

  it("uses create for planned entities and change for connections", async () => {
    const setup = await taskFixture();
    const [map] = await setup.client`insert into project_maps(project_id,revision_number) values (${setup.project.id},9) returning id`;
    const [first] = await setup.client`insert into map_entities(map_id,type,name,state) values (${map.id},'worker','Cupons','planned') returning id`;
    const [second] = await setup.client`insert into map_entities(map_id,type,name) values (${map.id},'backend','API') returning id`;
    const [connection] = await setup.client`insert into map_connections(map_id,source_id,target_id,type) values (${map.id},${second.id},${first.id},'calls') returning id`;
    const entityStart = await setup.caller.start({ projectId: setup.project.id, requestKey: "00000000-0000-4000-8000-000000000082", message: "Criar cupons", mapOrigin: { kind: "entity", itemId: first.id } });
    const connectionStart = await setup.caller.start({ projectId: setup.project.id, requestKey: "00000000-0000-4000-8000-000000000083", message: "Ajustar integração", mapOrigin: { kind: "connection", itemId: connection.id } });
    expect((await setup.taskDao.findScoped(setup.project.id, entityStart.taskId))?.mapOrigin?.operation).toBe("create");
    expect((await setup.taskDao.findScoped(setup.project.id, connectionStart.taskId))?.mapOrigin?.operation).toBe("change");
    await setup.client`update map_connections set removed_at = now() where id = ${connection.id}`;
    const replay = await setup.caller.start({ projectId: setup.project.id, requestKey: "00000000-0000-4000-8000-000000000083", message: "Ajustar integração", mapOrigin: { kind: "connection", itemId: connection.id } });
    expect(replay).toEqual(connectionStart);
  });

  it("V-02d rejects missing, removed, or foreign origins without creating a task", async () => {
    const setup = await taskFixture();
    const [map] = await setup.client`insert into project_maps(project_id) values (${setup.project.id}) returning id`;
    const [entity] = await setup.client`insert into map_entities(map_id,type,name,removed_at) values (${map.id},'backend','Removido',now()) returning id`;
    await expect(setup.caller.start({ projectId: setup.project.id, requestKey: "00000000-0000-4000-8000-000000000084", message: "Ajustar", mapOrigin: { kind: "entity", itemId: entity.id } })).rejects.toMatchObject({ cause: { reason: "map_target_invalid" } });
    await expect(setup.caller.start({ projectId: setup.project.id, requestKey: "00000000-0000-4000-8000-000000000085", message: "Ajustar", mapOrigin: { kind: "entity", itemId: "00000000-0000-4000-8000-000000000086" } })).rejects.toMatchObject({ cause: { reason: "map_target_invalid" } });
    const other = await foreignProject(setup);
    for (const mapOrigin of [{ kind: "entity" as const, itemId: other.entity.id }, { kind: "connection" as const, itemId: other.connection.id }]) await expect(setup.caller.start({ projectId: setup.project.id, requestKey: crypto.randomUUID(), message: "Ajustar", mapOrigin })).rejects.toMatchObject({ code: "BAD_REQUEST", cause: { reason: "map_target_invalid" } });
    expect(await setup.client`select id from tasks`).toHaveLength(0);
  });

  it("keeps the old request hash without an origin and includes an origin when present", async () => {
    const setup = await taskFixture();
    const [map] = await setup.client`insert into project_maps(project_id) values (${setup.project.id}) returning id`;
    const [one] = await setup.client`insert into map_entities(map_id,type,name) values (${map.id},'backend','API') returning id`;
    const [two] = await setup.client`insert into map_entities(map_id,type,name) values (${map.id},'backend','Banco') returning id`;
    const requestKey = "00000000-0000-4000-8000-000000000087";
    const original = { projectId: setup.project.id, requestKey, message: "Ajustar" };
    expect(await setup.caller.start(original)).toEqual(await setup.caller.start(original));
    const anotherKey = "00000000-0000-4000-8000-000000000088";
    const first = { ...original, requestKey: anotherKey, mapOrigin: { kind: "entity" as const, itemId: one.id } };
    await setup.caller.start(first);
    await expect(setup.caller.start({ ...first, mapOrigin: { kind: "entity", itemId: two.id } })).rejects.toMatchObject({ cause: { reason: "request_key_reused" } });
  });

  it("replays the same request after the map changes or the origin is removed", async () => {
    const setup = await taskFixture();
    const [map] = await setup.client`insert into project_maps(project_id,revision_number) values (${setup.project.id},7) returning id`;
    const [entity] = await setup.client`insert into map_entities(map_id,type,name,state) values (${map.id},'backend','API','planned') returning id`;
    const input = { projectId: setup.project.id, requestKey: crypto.randomUUID(), message: "Ajustar", mapOrigin: { kind: "entity" as const, itemId: entity.id } };
    const first = await setup.caller.start(input);
    await setup.client`update project_maps set revision_number = 9 where id = ${map.id}`;
    await setup.client`update map_entities set state = 'identified' where id = ${entity.id}`;
    expect(await setup.caller.start(input)).toEqual(first);
    await setup.client`update map_entities set removed_at = now() where id = ${entity.id}`;
    expect(await setup.caller.start(input)).toEqual(first);
    await expect(setup.caller.start({ ...input, message: "Outro pedido" })).rejects.toMatchObject({ cause: { reason: "request_key_reused" } });
  });

  it("does not require a target for an empty map but does for a map with active entities", async () => {
    const setup = await taskFixture();
    const [map] = await setup.client`insert into project_maps(project_id) values (${setup.project.id}) returning id`;
    const empty = await setup.caller.start({ projectId: setup.project.id, requestKey: "00000000-0000-4000-8000-000000000089", message: "Mapear" });
    expect((await setup.taskDao.findScoped(setup.project.id, empty.taskId))?.requiresMapTarget).toBe(false);
    await setup.client`insert into map_entities(map_id,type,name) values (${map.id},'backend','API')`;
    const populated = await setup.caller.start({ projectId: setup.project.id, requestKey: "00000000-0000-4000-8000-000000000090", message: "Ajustar API" });
    expect((await setup.taskDao.findScoped(setup.project.id, populated.taskId))?.requiresMapTarget).toBe(true);
  });
});
