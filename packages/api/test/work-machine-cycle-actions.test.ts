import { afterEach, describe, expect, it } from "vitest";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { NOTEBOOK } from "./two-machines-support";
import { machineCallers, scopeOfWork } from "./work-machine-routers-support";
import { expectRefusedBy, workRows } from "./work-machine-rows-support";
import { transferWorld } from "./work-transfer-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

const choice = { agent: "claude" as const, model: "sonnet", effort: "high" as const };

async function notebookWithCycle(kind: "review" | "qa" | "regression") {
  const world = await transferWorld();
  const cycle = await world.cycle({ kind, state: "failed", failure: "parou" });
  const notebook = await machineCallers(world.setup, NOTEBOOK);
  const scope = scopeOfWork(world.setup);
  const request = { ...scope, cycleId: cycle.id, revision: cycle.revision, action: "retry" as const };
  return { setup: world.setup, tasks: notebook.tasks, scope, request, before: await workRows(world.setup.database) };
}

describe("V-02c cycle actions from a machine that is not the owner", () => {
  it("V-02c refuses starting and acting on a review cycle", async () => {
    const { setup, tasks, scope, request, before } = await notebookWithCycle("review");
    await expectRefusedBy("casa", tasks.review.start({ ...scope, requestKey: crypto.randomUUID(), reviewer: choice, fixes: { default: choice, byType: [] }, partial: false, allowOpenSessions: false }));
    await expectRefusedBy("casa", tasks.review.request(request));
    expect(await workRows(setup.database)).toEqual(before);
  });

  it("V-02c refuses starting and acting on a QA cycle", async () => {
    const { setup, tasks, scope, request, before } = await notebookWithCycle("qa");
    await expectRefusedBy("casa", tasks.qa.start({ ...scope, requestKey: crypto.randomUUID(), qa: choice, executor: choice }));
    await expectRefusedBy("casa", tasks.qa.request(request));
    expect(await workRows(setup.database)).toEqual(before);
  });

  it("V-02c refuses starting and acting on a regression cycle", async () => {
    const { setup, tasks, scope, request, before } = await notebookWithCycle("regression");
    await expectRefusedBy("casa", tasks.regression.start({ ...scope, requestKey: crypto.randomUUID(), runner: choice, executor: choice }));
    await expectRefusedBy("casa", tasks.regression.request(request));
    expect(await workRows(setup.database)).toEqual(before);
  });
});
