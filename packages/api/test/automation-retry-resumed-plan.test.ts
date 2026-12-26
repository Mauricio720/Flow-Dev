import { afterEach, describe, expect, it } from "vitest";
import { automationRow, planAutomationWorld, userMessagesOf } from "./automation-engine-support";
import { DrizzleAutomationDao } from "../src/infra/database/dao/automation/drizzleAutomationDao";
import { runRow } from "./plan-run-step-support";
import { cycle } from "./session-worker-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

describe("automation resume of an interrupted plan", () => {
  it("resumes the plan run instead of messaging the old session when the worker runs before the resume finishes", async () => {
    const world = await planAutomationWorld([{ kind: "crash" }], [{ kind: "wait_message" }]);
    const automations = new DrizzleAutomationDao(world.setup.database);
    await automations.transition({ id: world.automation.id, revision: world.automation.revision, next: { state: "paused", pauseCode: "operator", pauseReason: "Pausada por Ana", pausedBy: world.setup.ownerId } });
    await cycle(world);
    await cycle(world);
    expect(await runRow(world)).toMatchObject({ state: "paused" });
    const paused = await automationRow(world);
    await automations.transition({ id: paused.id, revision: paused.revision, next: { state: "running", pauseCode: null, pauseReason: null, pausedBy: null }, event: { kind: "resumed", stage: "execution", actorId: world.setup.ownerId } });
    const [first] = await world.sessions();
    await cycle(world);
    expect(await runRow(world)).toMatchObject({ state: "running", resumeCount: 1 });
    expect(await userMessagesOf(world, first!.id)).toEqual([]);
    expect(await automationRow(world)).toMatchObject({ state: "running", stageRetries: 1 });
  });
});
