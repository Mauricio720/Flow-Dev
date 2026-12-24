import { afterEach, describe, expect, it } from "vitest";
import { DrizzleSessionSuccessionDao } from "../src/infra/database/dao/terminal/drizzleSessionSuccessionDao";
import { DrizzleTerminalSessionDao } from "../src/infra/database/dao/terminal/drizzleTerminalSessionDao";
import { closeTaskFixture } from "./task-api-support";
import { NOTEBOOK } from "./two-machines-support";
import { workRows } from "./work-machine-rows-support";
import { transferWorld, type TransferWorld } from "./work-transfer-support";

afterEach(closeTaskFixture);

const REFUSED = { reason: "work_on_other_machine", fieldErrors: { machine: "casa" } };

function notebookSession({ setup, decisionId }: TransferWorld, requestKey: string) {
  return { taskId: setup.taskId, projectId: setup.project.id, userId: setup.ownerId, planningDecisionId: decisionId, route: "tech_spec" as const, requestKey, checkoutPath: "/work/shop", branch: null, dirty: false, runtime: "flow_dev" as const, permissionMode: "bypass" as const, hostId: NOTEBOOK };
}

describe("V-02f session inserts verify the owner", () => {
  it("V-02f refuses creating a session from another machine", async () => {
    const world = await transferWorld();
    const before = await workRows(world.setup.database);
    await expect(new DrizzleTerminalSessionDao(world.setup.database).create(notebookSession(world, crypto.randomUUID()))).rejects.toMatchObject(REFUSED);
    expect(await workRows(world.setup.database)).toEqual(before);
  });

  it("V-02f refuses reopening a failed session from another machine", async () => {
    const world = await transferWorld();
    const requestKey = crypto.randomUUID();
    await world.session({ requestKey, status: "launch_failed", launchFailedAt: new Date(), launchError: "falhou" });
    const before = await workRows(world.setup.database);
    await expect(new DrizzleTerminalSessionDao(world.setup.database).create(notebookSession(world, requestKey))).rejects.toMatchObject(REFUSED);
    expect(await workRows(world.setup.database)).toEqual(before);
  });

  it("V-02f refuses succeeding a session of another machine", async () => {
    const world = await transferWorld();
    const old = await world.session({ hostId: NOTEBOOK, status: "running" });
    const before = await workRows(world.setup.database);
    const successor = { id: crypto.randomUUID(), requestKey: crypto.randomUUID(), agentAccountId: null };
    await expect(new DrizzleSessionSuccessionDao(world.setup.database).succeed({ oldSessionId: old.id, oldStatus: "ended", reason: "usage_limit", at: new Date(), successor })).rejects.toMatchObject(REFUSED);
    expect(await workRows(world.setup.database)).toEqual(before);
  });
});
