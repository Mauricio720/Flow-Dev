import { afterEach, describe, expect, it } from "vitest";
import { composedStepWorld } from "./automation-composed-step-support";
import { automationRow, historyOf } from "./automation-engine-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";

const RETRIED = { kind: "retried", stage: "review", round: 1 };

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

describe("automation cycle retries", () => {
  it("V-05b records one retry only after the stage service accepts it", async () => {
    const world = await composedStepWorld({ stage: "review" });
    await world.step.run();
    const [started] = await world.cycles();
    await world.changeCycle(started!.id, { state: "failed", failure: "Falha da etapa", pendingAction: null, pendingBy: null, pendingAt: null, updatedAt: new Date() });
    await world.step.run();
    expect((await world.cycles())[0]).toMatchObject({ id: started!.id, pendingAction: "retry" });
    expect(await automationRow(world)).toMatchObject({ state: "running", stageRetries: 1, sequence: 2 });
    expect(await historyOf(world)).toEqual([RETRIED]);
  });
});
