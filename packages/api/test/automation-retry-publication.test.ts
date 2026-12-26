import { afterEach, describe, expect, it } from "vitest";
import { automationRequestKey } from "../src/application/services/automation/automationRequestKeys";
import { taskPublications } from "../src/infra/database/schema";
import { composedStepWorld, seedStageCycle } from "./automation-composed-step-support";
import { automationRow, historyOf } from "./automation-engine-support";
import { HOME_MACHINE } from "./automation-world-support";
import { createWorkCodeService } from "../src/infra/workCodeComposition";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";

const RERUN = { kind: "retried", stage: "regression", round: 1 };
const REVIEWED = { startedAt: new Date("2026-12-26T01:00:00Z"), endedAt: new Date("2026-12-26T02:00:00Z") };

async function blockedPublicationWorld(reason: string) {
  const world = await composedStepWorld({ stage: "publication" });
  await seedStageCycle(world, REVIEWED);
  const codeTree = await createWorkCodeService(world.setup.database, HOME_MACHINE).current({ taskId: world.setup.taskId, projectId: world.setup.project.id });
  await seedStageCycle(world, { kind: "regression", stepRole: "regression", state: "approved", codeTree });
  const blocked = { taskId: world.setup.taskId, projectId: world.setup.project.id, hostId: HOME_MACHINE, startedBy: world.setup.ownerId, requestKey: crypto.randomUUID(), agent: "claude", model: "opus", effort: "max", branch: "flow/issue-41", baseBranch: "main", issueReference: "closes", state: "blocked", reason, finishedAt: new Date() };
  await world.setup.database.insert(taskPublications).values(blocked);
  const publications = () => world.setup.database.select().from(taskPublications).orderBy(taskPublications.startedAt);
  return { ...world, publications };
}

async function passedRegressionWorld(codeTree: string | null, stage: "regression" | "publication") {
  const world = await composedStepWorld({ stage });
  await seedStageCycle(world, REVIEWED);
  const approve = async (id: string) => world.changeCycle(id, { state: "approved", codeTree, endedAt: new Date() });
  const first = await seedStageCycle(world, { kind: "regression", stepRole: "regression", state: "approved", codeTree });
  const regressions = async () => (await world.cycles()).filter((cycle) => cycle.kind === "regression");
  return { ...world, first, approve, regressions };
}

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

describe("automation regression reruns with real events", () => {
  it.each([
    ["changed", "0000000000000000000000000000000000000000", "regression" as const, "O código mudou de novo depois da Regressão."],
    ["unknown", null, "regression" as const, "Não foi possível conferir se o código mudou depois da Regressão."],
    ["unknown, seen from the publication", null, "publication" as const, "Não foi possível conferir se o código mudou depois da Regressão."],
  ])("V-05f runs the regression again once when the code is %s and then pauses", async (_name, codeTree, stage, pauseReason) => {
    const world = await passedRegressionWorld(codeTree, stage);
    await world.step.run();
    const [rerun] = await world.regressions();
    expect(await world.regressions()).toHaveLength(2);
    expect(await historyOf(world)).toEqual([RERUN]);
    await world.approve(rerun!.id);
    await world.step.run();
    const paused = await automationRow(world);
    expect(paused).toMatchObject({ state: "paused", stage: "regression", pauseCode: "stage_failed", pauseReason });
    await world.step.run();
    await world.step.run();
    expect((await automationRow(world)).revision).toBe(paused.revision);
    expect(await world.regressions()).toHaveLength(2);
    await world.resume();
    await world.step.run();
    expect(await world.regressions()).toHaveLength(3);
  });

  it("V-05d pauses at once on a publication that hit the usage limit and tries it once after resume", async () => {
    const reason = "Limite de uso da conta Principal atingido. Libera às 20:30.";
    const world = await blockedPublicationWorld(reason);
    await world.step.run();
    const paused = await automationRow(world);
    expect(paused).toMatchObject({ state: "paused", pauseCode: "usage_limit", pauseReason: reason, sequence: 0 });
    await world.step.run();
    expect((await automationRow(world)).revision).toBe(paused.revision);
    await world.resume();
    await world.step.run();
    expect((await automationRow(world)).sequence).toBe(1);
  });
});

describe("automation publication retry", () => {
  it("V-05f restarts a blocked publication with the next request sequence", async () => {
    const world = await blockedPublicationWorld("Push recusado");
    await world.step.run();
    const requestKey = automationRequestKey({ automationId: world.automation.id, sequence: 1 });
    expect((await world.publications()).map((row) => row.requestKey)).toContain(requestKey);
    expect(await world.publications()).toHaveLength(2);
    expect(await historyOf(world)).toEqual([{ kind: "retried", stage: "publication", round: null }]);
    expect(await automationRow(world)).toMatchObject({ state: "running", sequence: 1, stageRetries: 1 });
  });
});
