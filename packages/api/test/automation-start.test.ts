import { afterEach, describe, expect, it } from "vitest";
import { AutomationService } from "../src/application/services/automation/automationService";
import { AutomationSituationReader } from "../src/application/services/automation/automationSituation";
import { DrizzleAutomationDao } from "../src/infra/database/dao/automation/drizzleAutomationDao";
import { automationConfig, automationSupport, planAutomationConfig, readyDeps } from "./automation-support";
import { AGENT, automationRows, automationWorld, seedCycle, TASK_IDS, worldConfig } from "./automation-world-support";
import { closeTaskFixture } from "./task-api-support";
import { projectLocalCheckouts } from "../src/infra/database/schema";
import { cleanupTerminalFolders } from "./terminal-support";

const situation = { route: "plan", busy: false, needsAnswer: false, sessionId: null, execution: { state: "idle", tasksComplete: false, planRunning: false, verdict: null, sessionId: null, sessionStatus: null, failure: null, pauseReason: null, usageLimited: null, pauseCode: null, endedByOperator: false, startedAt: null, endedAt: null }, review: null, qa: null, regression: null, publication: null } as const;

describe("automation start", () => {
  it("stores one running automation with its initial stage rules and is idempotent by request key", async () => {
    const { setup, close } = await automationSupport();
    try {
      const service = new AutomationService({ ...readyDeps, automations: new DrizzleAutomationDao(setup.database), situations: { read: async () => situation } as unknown as AutomationSituationReader, authorization: { requireOperate: async () => {} }, hostId: "host-test", defaults: async () => automationConfig });
      const input = { projectId: setup.project.id, taskId: setup.taskId, actorId: setup.ownerId, requestKey: crypto.randomUUID(), config: planAutomationConfig };
      const first = await service.start(input);
      const repeated = await service.start(input);
      expect(first).toMatchObject({ state: "running", stage: "execution", stageRules: { roundLimit: 3, acceptCaveats: false } });
      expect(repeated.id).toBe(first.id);
    } finally { await close(); }
  });
  it("rejects direct execution configuration that includes a review stage", async () => {
    const { setup, close } = await automationSupport();
    try {
      const direct = { ...situation, route: "direct" as const };
      const service = new AutomationService({ ...readyDeps, automations: new DrizzleAutomationDao(setup.database), situations: { read: async () => direct } as unknown as AutomationSituationReader, authorization: { requireOperate: async () => {} }, hostId: "host-test", defaults: async () => automationConfig });
      await expect(service.start({ projectId: setup.project.id, taskId: setup.taskId, actorId: setup.ownerId, requestKey: crypto.randomUUID(), config: { ...automationConfig, review: { reviewer: automationConfig.regression.runner, fixes: { default: automationConfig.regression.executor, byType: [] } } } })).rejects.toMatchObject({ reason: "automation_config_invalid", fieldErrors: { field: "review" } });
    } finally { await close(); }
  });
  it("keeps concurrent starts with different keys to one active automation", async () => {
    const { setup, close } = await automationSupport();
    try {
      const service = new AutomationService({ ...readyDeps, automations: new DrizzleAutomationDao(setup.database), situations: { read: async () => situation } as unknown as AutomationSituationReader, authorization: { requireOperate: async () => {} }, hostId: "host-test", defaults: async () => automationConfig });
      const request = (requestKey: string) => service.start({ projectId: setup.project.id, taskId: setup.taskId, actorId: setup.ownerId, requestKey, config: planAutomationConfig });
      const results = await Promise.allSettled([request(crypto.randomUUID()), request(crypto.randomUUID())]);
      expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(1);
      expect(results.filter((result) => result.status === "rejected")).toHaveLength(1);
      const rejection = results.find((result) => result.status === "rejected");
      expect(rejection).toMatchObject({ reason: { reason: "automation_active" } });
      expect(await new DrizzleAutomationDao(setup.database).findActive(setup.taskId)).not.toBeNull();
    } finally { await close(); }
  });
});

const allDone = Object.fromEntries(TASK_IDS.map((id) => [id, "completed"]));
const withQa = { ...worldConfig, qa: { qa: AGENT, executor: AGENT } };

describe("automation start against the real work", () => {
  afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

  it("V-02d starts at execution and stores the configuration and stage rules", async () => {
    const world = await automationWorld();
    expect(await world.start({ config: { ...worldConfig, roundLimit: 10, acceptCaveats: true } })).toMatchObject({ state: "running", stage: "execution" });
    const [row] = await automationRows(world);
    expect(row).toMatchObject({ config: { ...worldConfig, roundLimit: 10, acceptCaveats: true }, stageRules: { roundLimit: 10, acceptCaveats: true } });
  });

  it.each([["accepted", "qa"], ["reviewing", "review"]])("V-02d with finished tasks and a %s review starts at %s", async (state, stage) => {
    const world = await automationWorld({ statuses: allDone, items: null });
    await seedCycle(world, state);
    expect((await world.start({ config: withQa })).stage).toBe(stage);
    expect((await world.controller.get(world.actor, world.scope)).automation).toMatchObject({ stage, round: stage === "review" ? 1 : null });
  });

  it("V-02d starts with a linked clone not yet assigned to this machine", async () => {
    const world = await automationWorld();
    await world.setup.database.update(projectLocalCheckouts).set({ hostId: "" });
    expect((await world.start()).state).toBe("running");
  });
});
