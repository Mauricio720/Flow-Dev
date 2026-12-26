import { afterEach, describe, expect, it, vi } from "vitest";
import { AutomationService } from "../src/application/services/automation/automationService";
import { DrizzleAutomationDao } from "../src/infra/database/dao/automation/drizzleAutomationDao";
import { automationConfig, automationSupport, readyDeps, seedAutomation } from "./automation-support";
import { AGENT, automationRows, automationWorld, worldConfig } from "./automation-world-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";

describe("automation controls", () => {
  it("pauses, resumes with a fresh retry and cancels without touching the stage", async () => {
    const { setup, close } = await automationSupport();
    try {
      const record = await seedAutomation(setup, { stageRetries: 1 });
      const service = new AutomationService({ ...readyDeps, automations: new DrizzleAutomationDao(setup.database), situations: { read: async () => ({}) } as never, authorization: { requireOperate: async () => {} }, hostId: "host-new", defaults: async () => automationConfig });
      const input = { projectId: setup.project.id, taskId: setup.taskId, actorId: setup.ownerId, actorName: "Ana", revision: record.revision };
      const paused = await service.pause(input);
      expect(paused).toMatchObject({ state: "paused", pause: { code: "operator", reason: "Pausada por Ana" }, stage: "review" });
      const resumed = await service.resume({ ...input, revision: paused.revision });
      expect(resumed).toMatchObject({ state: "running", stage: "review", stageRetries: 0, hostId: "host-new" });
      const cancelled = await service.cancel({ ...input, revision: resumed.revision });
      expect(cancelled).toMatchObject({ state: "cancelled", stage: "review" });
      expect(cancelled.endedAt).not.toBeNull();
    } finally { await close(); }
  });
  it("pauses and resumes the plan while the execution stage is active", async () => {
    const { setup, close } = await automationSupport();
    try {
      const record = await seedAutomation(setup, { stage: "execution" });
      const plan = { pause: vi.fn(async () => undefined), resume: vi.fn(async () => undefined) };
      const service = new AutomationService({ ...readyDeps, automations: new DrizzleAutomationDao(setup.database), situations: { read: async () => ({}) } as never, authorization: { requireOperate: async () => {} }, hostId: "host-test", defaults: async () => automationConfig, plan });
      const input = { projectId: setup.project.id, taskId: setup.taskId, actorId: setup.ownerId, actorName: "Ana", revision: record.revision };
      const paused = await service.pause(input);
      await service.resume({ ...input, revision: paused.revision });
      expect(plan.pause).toHaveBeenCalledWith(input);
      expect(plan.resume).toHaveBeenCalledWith({ ...input, revision: paused.revision });
    } finally { await close(); }
  });
});

const retired = { agent: "claude", model: "retired", effort: "max" };

async function running() {
  const world = await automationWorld();
  const record = await world.start();
  const update = (config: Record<string, unknown>) => world.controller.update(world.actor, { ...world.scope, revision: record.revision, config: config as never });
  return { ...world, record, update };
}

describe("automation configuration update", () => {
  afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

  it.each([
    ["a model out of the catalog", { ...worldConfig, regression: { runner: retired, executor: AGENT } }, "choice_invalid", { field: "regression.runner" }],
    ["an invalid base", { ...worldConfig, publication: { choice: AGENT, baseBranch: "bad..name" } }, "publication_base_invalid", { field: "publication.baseBranch" }],
    ["an empty base", { ...worldConfig, publication: { choice: AGENT, baseBranch: "" } }, "automation_config_invalid", { field: "publication.baseBranch" }],
    ["a plan without a review stage", { ...worldConfig, review: null }, "automation_config_invalid", { field: "review" }],
    ["a round limit over the maximum", { ...worldConfig, roundLimit: 11 }, "automation_config_invalid", { field: "roundLimit" }],
  ])("refuses %s and keeps the stored configuration", async (_name, config, reason, fieldErrors) => {
    const world = await running();
    await expect(world.update(config)).rejects.toMatchObject({ reason, fieldErrors });
    expect((await automationRows(world))[0]).toMatchObject({ revision: world.record.revision, config: worldConfig });
  });

  it("stores a valid change to stages that did not start", async () => {
    const world = await running();
    const config = { ...worldConfig, publication: { choice: AGENT, baseBranch: "develop" } };
    expect(await world.update(config)).toMatchObject({ revision: world.record.revision + 1, config });
  });
});
