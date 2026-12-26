import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { taskArtifacts, taskArtifactVersions, taskPublications, tasks } from "../src/infra/database/schema";
import { taskErrorMessage } from "../src/application/services/tasks/taskErrorMessage";
import { CLAIM_REASON, expectHeld, expectMovesAfterResume, stepWorld } from "./automation-step-work-support";
import { bindMachine, HOME_MACHINE, seedCycle, worldConfig } from "./automation-world-support";
import { moveClaimTo } from "./session-interaction-support";
import { seedVersions } from "./task-set-support";
import { closeTaskFixture } from "./task-api-support";
import { HARNESS_NOW } from "./terminal-harness";
import { cleanupTerminalFolders } from "./terminal-support";
import { NOTEBOOK } from "./two-machines-support";

describe("automation step work checks", () => {
  afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

  it("V-11e pauses without starting anything and the new operator resumes as responsible", async () => {
    const world = await stepWorld();
    await moveClaimTo(world.setup, world.setup.readerId);
    await expectHeld(world, CLAIM_REASON);
    await world.setup.authorize(world.setup.readerId);
    await world.resume(world.setup.readerId);
    await seedCycle(world, "reviewing");
    await world.step.run();
    expect(await world.row()).toMatchObject({ state: "running", startedBy: world.setup.readerId, pauseCode: null });
  });

  it("V-11g pauses while the planning is reopened and only resume moves it again", async () => {
    const world = await stepWorld();
    const planning = (planningStatus: string) => world.setup.database.update(tasks).set({ planningStatus }).where(eq(tasks.id, world.setup.taskId));
    await planning("review");
    await expectHeld(world, "O planejamento não está mais aprovado.");
    await planning("approved");
    await expectMovesAfterResume(world);
  });

  it("V-11g pauses while the tasks cannot be read and only resume moves it again", async () => {
    const world = await stepWorld();
    const broken = await seedVersions(world.setup, { path: "docs/specs/outra/_tasks.md", versions: [{ skill: "spec-to-tasks", content: "sem tabela", at: "2027-01-01T00:00:00Z" }] });
    await expectHeld(world, taskErrorMessage("task_set_unavailable"));
    await world.setup.database.delete(taskArtifactVersions).where(eq(taskArtifactVersions.artifactId, broken.id));
    await world.setup.database.delete(taskArtifacts).where(eq(taskArtifacts.id, broken.id));
    await expectMovesAfterResume(world);
  });

  it("V-11g pauses with the catalog message when the model is gone as the stage arrives", async () => {
    const world = await stepWorld();
    const retired = { agent: "claude", model: "retired", effort: "max" };
    await world.change({ config: { ...worldConfig, review: { ...worldConfig.review, reviewer: retired } } });
    await expectHeld(world, taskErrorMessage("choice_invalid"));
    await world.change({ config: worldConfig });
    await expectMovesAfterResume(world);
  });

  it("V-11g pauses when the work is bound to another machine", async () => {
    const world = await stepWorld();
    await bindMachine(world, NOTEBOOK);
    await expectHeld(world, "O trabalho mudou de máquina.");
  });

  it("V-11e replaces another system pause with the work problem", async () => {
    const world = await stepWorld();
    await world.change({ state: "paused", pauseCode: "caveats", pauseReason: "Ressalvas" });
    await moveClaimTo(world.setup, world.setup.readerId);
    await expectHeld(world, CLAIM_REASON);
  });

  it("V-11e keeps a pause made by the operator", async () => {
    const world = await stepWorld();
    await world.change({ state: "paused", pauseCode: "operator", pauseReason: "Pausada por Ana" });
    const before = await world.row();
    await moveClaimTo(world.setup, world.setup.readerId);
    await world.step.run();
    expect(await world.row()).toEqual(before);
  });

  it("V-11e completes instead of pausing when the pull request is already open", async () => {
    const world = await stepWorld();
    await world.setup.database.insert(taskPublications).values({ taskId: world.setup.taskId, projectId: world.setup.project.id, hostId: HOME_MACHINE, startedBy: world.setup.ownerId, requestKey: crypto.randomUUID(), agent: "claude", model: "opus", effort: "max", branch: "flow/issue-41", baseBranch: "main", issueReference: "closes", state: "opened", prUrl: "https://github.com/acme/private/pull/7", finishedAt: HARNESS_NOW, revision: 2 });
    await moveClaimTo(world.setup, world.setup.readerId);
    await world.step.run();
    expect(await world.row()).toMatchObject({ state: "completed", pauseCode: null });
  });
});
