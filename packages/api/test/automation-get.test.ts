import { describe, expect, it, vi } from "vitest";
import { AutomationService } from "../src/application/services/automation/automationService";
import { DrizzleAutomationDao } from "../src/infra/database/dao/automation/drizzleAutomationDao";
import { automationConfig, automationSupport, readyDeps, seedAutomation } from "./automation-support";

const situation = { route: "plan", busy: true, needsAnswer: false, sessionId: null, execution: {}, review: null, qa: null, regression: null, publication: null };

describe("automation read", () => {
  it("returns a completed automation, hides a cancelled one and suggests the last configuration", async () => {
    const { setup, close } = await automationSupport();
    try {
      const defaults = vi.fn(async () => automationConfig);
      const service = new AutomationService({ ...readyDeps, automations: new DrizzleAutomationDao(setup.database), situations: { read: async () => situation } as never, authorization: { requireOperate: async () => {} }, hostId: "host-test", defaults });
      const input = { projectId: setup.project.id, taskId: setup.taskId };
      const config = { ...automationConfig, roundLimit: 7 };
      await seedAutomation(setup, { state: "completed", config, endedAt: new Date() });
      const completed = await service.get(input);
      expect(completed.automation).toMatchObject({ state: "completed" });
      expect(completed.eligibility).toEqual({ available: true, reason: null });
      expect(defaults).toHaveBeenLastCalledWith(expect.objectContaining({ previous: config }));
      await seedAutomation(setup, { state: "cancelled", endedAt: new Date(), createdAt: new Date(Date.now() + 1_000) });
      expect((await service.get(input)).automation).toBeNull();
    } finally { await close(); }
  });
});
