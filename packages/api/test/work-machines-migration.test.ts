import { afterEach, describe, expect, it } from "vitest";
import { applyMigration } from "./database";
import { closeTaskFixture, taskFixture } from "./task-api-support";
import { CASA, NOTEBOOK } from "./two-machines-support";
import { beforeWorkMachines, sessionsInCasaThenNotebook, type MigrationWorld } from "./work-machines-migration-support";

afterEach(closeTaskFixture);

const failed = { status: "launch_failed", launchFailedAt: new Date("2026-12-03T10:00:00.000Z"), launchError: "falhou" };

const WITHOUT_OWNER: Array<[string, (world: MigrationWorld) => Promise<unknown>]> = [
  ["only failed sessions", (world) => world.session(CASA, "2026-12-01T10:00:00.000Z", failed)],
  ["no session", async () => undefined],
  ["only sessions without a host", (world) => world.session(null, "2026-12-01T10:00:00.000Z")],
];

describe("0075 work machines migration: owner of existing work", () => {
  it("V-10a gives the work to the machine of the latest session, at version 1 and without an author", async () => {
    const world = await beforeWorkMachines();
    await sessionsInCasaThenNotebook(world);
    await world.migrate();
    expect(await world.owners()).toEqual([{ host_id: NOTEBOOK, version: 1, assigned_by: null }]);
  });

  it("V-10b ignores a later session that failed to open", async () => {
    const world = await beforeWorkMachines();
    await world.session(CASA, "2026-12-01T10:00:00.000Z");
    await world.session(NOTEBOOK, "2026-12-02T10:00:00.000Z", failed);
    await world.migrate();
    expect(await world.owners()).toMatchObject([{ host_id: CASA }]);
  });

  it.each(WITHOUT_OWNER)("V-10c leaves work with %s without an owner", async (_case, seed) => {
    const world = await beforeWorkMachines();
    await seed(world);
    await world.migrate();
    expect(await world.owners()).toEqual([]);
  });

  it("V-10g creates the machine schema and can be rolled back and applied again", async () => {
    const setup = await taskFixture();
    const columns = () => setup.client`select to_regclass('task_machines') as machine_table, (select count(*)::int from information_schema.columns where table_name = 'project_local_checkouts' and column_name = 'host_id') as checkout_host_column, (select count(*)::int from information_schema.columns where table_name = 'terminal_session_hosts' and column_name = 'last_seen_at') as last_seen_column`;
    const migrated = { machine_table: "task_machines", checkout_host_column: 1, last_seen_column: 1 };
    expect(await columns()).toEqual([migrated]);
    await applyMigration(setup.client, "0075_work_machines_rollback");
    expect(await columns()).toEqual([{ machine_table: null, checkout_host_column: 0, last_seen_column: 0 }]);
    await applyMigration(setup.client, "0075_work_machines");
    expect(await columns()).toEqual([migrated]);
  });
});
