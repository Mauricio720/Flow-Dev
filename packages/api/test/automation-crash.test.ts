import { afterEach, describe, expect, it } from "vitest";
import { automationRequestKey } from "../src/application/services/automation/automationRequestKeys";
import { taskPublications } from "../src/infra/database/schema";
import { createWorkCodeService } from "../src/infra/workCodeComposition";
import { composedStepWorld, seedStageCycle } from "./automation-composed-step-support";
import { automationRow } from "./automation-engine-support";
import { HOME_MACHINE } from "./automation-world-support";
import { runRow } from "./plan-run-step-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";

const REVIEWED = { startedAt: new Date("2026-12-26T01:00:00Z"), endedAt: new Date("2026-12-26T02:00:00Z") };

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

async function regressedWorld() {
  const world = await composedStepWorld({ stage: "publication", sequence: 1 });
  await seedStageCycle(world, REVIEWED);
  const codeTree = await createWorkCodeService(world.setup.database, HOME_MACHINE).current({ taskId: world.setup.taskId, projectId: world.setup.project.id });
  await seedStageCycle(world, { kind: "regression", stepRole: "regression", state: "approved", codeTree });
  const publications = () => world.setup.database.select().from(taskPublications);
  return { ...world, publications };
}

describe("automation crash recovery", () => {
  it("V-07b does not open a second cycle when the first one exists after restart", async () => {
    const world = await composedStepWorld({ stage: "review", sequence: 1 });
    await seedStageCycle(world, { state: "reviewing" });
    await world.step.run();
    expect(await world.cycles()).toHaveLength(1);
    expect(await automationRow(world)).toMatchObject({ sequence: 1, revision: world.automation.revision });
  });

  it("V-07a can make one start request after a crash before the service call", async () => {
    const world = await composedStepWorld({ stage: "execution", sequence: 1 }, {});
    await world.step.run();
    await world.step.run();
    expect(await runRow(world)).toMatchObject({ state: "running" });
    expect(await automationRow(world)).toMatchObject({ sequence: 2 });
  });

  it("V-07b completes an automation after a publication is visible following restart", async () => {
    const world = await regressedWorld();
    const requestKey = automationRequestKey({ automationId: world.automation.id, sequence: 1 });
    const opened = { taskId: world.setup.taskId, projectId: world.setup.project.id, hostId: HOME_MACHINE, startedBy: world.setup.ownerId, requestKey, agent: "claude", model: "opus", effort: "max", branch: "flow/issue-41", baseBranch: "main", issueReference: "closes", state: "opened", prUrl: "https://github.com/acme/private/pull/68", finishedAt: new Date() };
    const [publication] = await world.setup.database.insert(taskPublications).values(opened).returning();
    await world.step.run();
    await world.step.run();
    expect(await automationRow(world)).toMatchObject({ state: "completed", publicationId: publication!.id });
    expect(await world.publications()).toHaveLength(1);
  });

  it("V-07c opens one publication after a crash before the call and keeps it on restart", async () => {
    const world = await regressedWorld();
    await world.step.run();
    await world.step.run();
    const requestKey = automationRequestKey({ automationId: world.automation.id, sequence: 2 });
    expect(await world.publications()).toMatchObject([{ requestKey }]);
    expect(await automationRow(world)).toMatchObject({ state: "running", sequence: 2 });
  });
});
