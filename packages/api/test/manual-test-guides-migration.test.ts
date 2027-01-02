import { afterEach, describe, expect, it } from "vitest";
import { SESSION_PURPOSES } from "../src/application/terminal/sessionPurposeKind";
import { taskManualTestGuides, taskTerminalSessions } from "../src/infra/database/schema";
import { applyMigration } from "./database";
import { closeTaskFixture } from "./task-api-support";
import { sessionValues, world } from "./terminal-tracking-support";

afterEach(closeTaskFixture);

describe("0066 manual test guides migration", () => {
  it("keeps current purposes, constrains active generations, and rolls back cleanly", async () => {
    const { setup, decisionId } = await world();
    for (const purpose of SESSION_PURPOSES.filter((candidate) => !["execution_review", "regression", "regression_execute", "map_reconciliation"].includes(candidate))) {
      const [session] = await setup.database.insert(taskTerminalSessions).values(sessionValues(setup, decisionId, { purpose })).returning();
      expect(session!.purpose).toBe(purpose);
    }
    await expect(setup.database.insert(taskTerminalSessions).values(sessionValues(setup, decisionId, { purpose: "unknown" }))).rejects.toThrow();
    await insertGuide(setup, "queued");
    await expect(insertGuide(setup, "queued")).rejects.toThrow();
    await setup.database.delete(taskManualTestGuides);
    await insertGuide(setup, "generating");
    await expect(insertGuide(setup, "generating")).rejects.toThrow();
    const [manualSession] = await setup.database.insert(taskTerminalSessions).values(sessionValues(setup, decisionId, { purpose: "manual_test" })).returning();
    await applyMigration(setup.client, "0066_manual_test_guides_rollback");
    const [removed] = await setup.client`select id from task_terminal_sessions where id = ${manualSession!.id}`;
    expect(removed).toBeUndefined();
    const [table] = await setup.client`select to_regclass('task_manual_test_guides') as name`;
    expect(table!.name).toBeNull();
    await expect(setup.database.insert(taskTerminalSessions).values(sessionValues(setup, decisionId, { purpose: "manual_test" }))).rejects.toThrow();
    await applyMigration(setup.client, "0066_manual_test_guides");
    const [reapplied] = await setup.database.insert(taskTerminalSessions).values(sessionValues(setup, decisionId, { purpose: "manual_test" })).returning();
    expect(reapplied!.purpose).toBe("manual_test");
  });
});

async function insertGuide(setup: Awaited<ReturnType<typeof world>>["setup"], state: "queued" | "generating") {
  return setup.database.insert(taskManualTestGuides).values({ taskId: setup.taskId, projectId: setup.project.id, hostId: "host", trigger: "tasks_completed", actorId: setup.ownerId, agent: "claude", model: "opus", effort: "high", state });
}
