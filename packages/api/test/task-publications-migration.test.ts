import { afterEach, describe, expect, it } from "vitest";
import { taskTerminalSessions, taskWorktreeChoices } from "../src/infra/database/schema";
import { applyMigration } from "./database";
import { closeTaskFixture } from "./task-api-support";
import { sessionValues, world } from "./terminal-tracking-support";

afterEach(closeTaskFixture);

describe("0059 task publications migration", () => {
  it("adds nullable removal fields and accepts publish sessions", async () => {
    const { setup, decisionId } = await world();
    const [choice] = await setup.database.insert(taskWorktreeChoices).values({ taskId: setup.taskId, mode: "checkout", chosenByUserId: setup.ownerId }).returning();
    expect(choice).toMatchObject({ removedAt: null, removedBy: null });
    const [session] = await setup.database.insert(taskTerminalSessions).values(sessionValues(setup, decisionId, { purpose: "publish" })).returning();
    expect(session!.purpose).toBe("publish");
    await applyMigration(setup.client, "0079_base_integrations_rollback");
    await applyMigration(setup.client, "0078_task_automations_rollback");
    await applyMigration(setup.client, "0059_task_publications_rollback");
    const [rolledBack] = await setup.client`select purpose from task_terminal_sessions where id = ${session!.id}`;
    expect(rolledBack!.purpose).toBe("route");
    await applyMigration(setup.client, "0059_task_publications");
    await applyMigration(setup.client, "0078_task_automations");
    await applyMigration(setup.client, "0079_base_integrations");
  });
});
