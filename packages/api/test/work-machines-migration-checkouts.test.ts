import { afterEach, describe, expect, it } from "vitest";
import { applyMigration } from "./database";
import { closeTaskFixture, taskFixture } from "./task-api-support";
import { CASA, NOTEBOOK } from "./two-machines-support";
import { beforeWorkMachines, sessionsInCasaThenNotebook } from "./work-machines-migration-support";

afterEach(closeTaskFixture);

describe("0075 work machines migration: folders already configured", () => {
  it("V-10d gives the folder to the machine of the latest session of the person", async () => {
    const world = await beforeWorkMachines();
    await sessionsInCasaThenNotebook(world);
    await world.host(CASA, "2026-12-20T10:00:00.000Z");
    await world.checkout(world.setup.ownerId);
    await world.migrate();
    expect(await world.checkoutHost(world.setup.ownerId)).toEqual([NOTEBOOK]);
  });

  it("V-10e gives the folder of a person without sessions to the machine with the latest signal", async () => {
    const world = await beforeWorkMachines();
    await world.host(CASA, "2026-12-01T10:00:00.000Z");
    await world.host(NOTEBOOK, "2026-12-02T10:00:00.000Z");
    await world.checkout(world.setup.readerId);
    await world.migrate();
    expect(await world.checkoutHost(world.setup.readerId)).toEqual([NOTEBOOK]);
  });

  it("V-10f leaves the folder without a machine when there is no session nor registered machine", async () => {
    const world = await beforeWorkMachines();
    await world.checkout(world.setup.ownerId);
    await world.migrate();
    expect(await world.checkoutHost(world.setup.ownerId)).toEqual([""]);
  });

  it("V-10g keeps, on rollback, the most recently updated folder of the two and restores the old key", async () => {
    const setup = await taskFixture();
    const { client, ownerId, project } = setup;
    const save = (hostId: string, path: string, updatedAt: string) => client`insert into project_local_checkouts (user_id, project_id, host_id, path, verified_at, updated_at) values (${ownerId}, ${project.id}, ${hostId}, ${path}, now(), ${updatedAt})`;
    await save(NOTEBOOK, "/work/newest", "2026-12-02T10:00:00.000Z");
    await save(CASA, "/home/ana/oldest", "2026-12-01T10:00:00.000Z");
    await applyMigration(client, "0075_work_machines_rollback");
    expect(await client`select path from project_local_checkouts`).toEqual([{ path: "/work/newest" }]);
    const [key] = await client`select count(*)::int as total from information_schema.table_constraints where table_name = 'project_local_checkouts' and constraint_name = 'project_local_checkouts_user_id_project_id_pk'`;
    expect(key).toEqual({ total: 1 });
    await applyMigration(client, "0075_work_machines");
    expect(await client`select path from project_local_checkouts`).toEqual([{ path: "/work/newest" }]);
  });
});
