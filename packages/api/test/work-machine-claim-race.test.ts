import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Database } from "../src/infra/database/client";
import { DrizzleTerminalSessionDao } from "../src/infra/database/dao/terminal/drizzleTerminalSessionDao";
import * as schema from "../src/infra/database/schema";
import { closeTaskFixture } from "./task-api-support";
import { executionWorld } from "./terminal-execution-support";
import { CASA, NOTEBOOK } from "./two-machines-support";
import { ownerRows } from "./work-machine-rows-support";

afterEach(closeTaskFixture);

type World = Awaited<ReturnType<typeof executionWorld>>;

function gate() {
  let open = () => {};
  const opened = new Promise<void>((resolve) => { open = resolve; });
  return { open, opened };
}

function createSession(database: Database, { setup, decisionId }: World, hostId: string) {
  return new DrizzleTerminalSessionDao(database).create({ taskId: setup.taskId, projectId: setup.project.id, userId: setup.ownerId, planningDecisionId: decisionId, route: "tech_spec", requestKey: crypto.randomUUID(), checkoutPath: "/work/shop", branch: null, dirty: false, runtime: "flow_dev", permissionMode: "bypass", hostId });
}

describe("two machines starting a work without an owner", () => {
  it("V-01b accepts one of them and refuses the other with the name of the winner", async () => {
    const world = await executionWorld();
    const client = postgres(world.setup.url, { max: 1, onnotice: () => {} });
    const inserted = gate();
    const commit = gate();
    const casa = world.setup.database.transaction(async (tx) => {
      await createSession(tx as unknown as Database, world, CASA);
      inserted.open();
      await commit.opened;
    });
    await inserted.opened;
    const notebook = createSession(drizzle(client, { schema }) as unknown as Database, world, NOTEBOOK).catch((error: unknown) => error);
    await vi.waitFor(async () => expect(await world.setup.client`select pid from pg_stat_activity where datname = current_database() and wait_event_type = 'Lock'`).toHaveLength(1));
    commit.open();
    await casa;
    expect(await notebook).toMatchObject({ reason: "work_on_other_machine", fieldErrors: { machine: "casa" } });
    await client.end();
    expect(await world.setup.database.select().from(schema.taskTerminalSessions)).toMatchObject([{ hostId: CASA }]);
    expect(await ownerRows(world.setup.database)).toEqual([{ hostId: CASA, version: 1 }]);
  });
});
