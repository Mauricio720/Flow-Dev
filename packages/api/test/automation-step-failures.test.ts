import { describe, expect, it, vi } from "vitest";
import { AutomationPauser } from "../src/application/services/automation/automationPauser";
import { AutomationRetry } from "../src/application/services/automation/automationRetry";
import { AutomationStep } from "../src/application/services/automation/automationStep";
import { DrizzleAutomationDao } from "../src/infra/database/dao/automation/drizzleAutomationDao";
import { automationSupport, seedAutomation } from "./automation-support";
import { completedPlanSituation } from "./automation-step-support";

const RAW = "connect ECONNREFUSED 10.0.0.1 password=SEGREDO";

async function failingStep(apply: () => Promise<never>) {
  const { setup, close } = await automationSupport();
  const record = await seedAutomation(setup, { stage: "review" });
  const dao = new DrizzleAutomationDao(setup.database);
  const notify = vi.fn(async () => undefined);
  const log = vi.fn();
  const step = new AutomationStep({ automations: dao, guards: { read: async () => completedPlanSituation() }, actions: { apply }, pauser: new AutomationPauser(dao, notify), retry: new AutomationRetry(dao), hostId: "host-test", now: () => new Date(), log });
  return { setup, close, record, dao, notify, log, step };
}

describe("automation step failures", () => {
  it("retries an unexpected failure once and then pauses without showing the raw error", async () => {
    const world = await failingStep(async () => { throw Object.assign(new Error(RAW), { cause: { code: "ECONNREFUSED" } }); });
    try {
      await world.step.run();
      await world.step.run();
      expect(await world.dao.findActive(world.setup.taskId)).toMatchObject({ state: "paused", pauseCode: "stage_failed", pauseReason: "Não foi possível iniciar a etapa." });
      expect(world.log).toHaveBeenCalledWith(expect.objectContaining({ event: "automation.step_failed", code: "ECONNREFUSED" }));
      expect(JSON.stringify([world.log.mock.calls, await world.dao.events(world.record.id)])).not.toContain("SEGREDO");
    } finally { await world.close(); }
  });

  it.each([[499, 499], [500, 500], [501, 500], [5000, 500]])("stores a pause reason of %i characters as %i and still sends the notice", async (length, stored) => {
    const world = await failingStep(async () => { throw new Error("unused"); });
    try {
      await new AutomationPauser(world.dao, world.notify).pause((await world.dao.findActive(world.setup.taskId))!, "work_changed", "a".repeat(length));
      expect((await world.dao.findActive(world.setup.taskId))?.pauseReason).toHaveLength(stored);
      expect(world.notify).toHaveBeenCalledWith(expect.objectContaining({ reason: expect.any(String) }));
    } finally { await world.close(); }
  });
});
