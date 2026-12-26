import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { taskAutomations } from "../src/infra/database/schema";
import { DrizzleNotificationRelevanceDao } from "../src/infra/database/dao/notifications/drizzleNotificationRelevanceDao";
import { automationSupport, seedAutomation } from "./automation-support";

describe("automation pause notification relevance", () => {
  it("keeps one pause occurrence relevant only until the automation changes", async () => {
    const { setup, close } = await automationSupport();
    try {
      const automation = await seedAutomation(setup, { state: "paused", revision: 2, pauseCode: "operator", pauseReason: "Pausada por Ana", pausedBy: setup.ownerId });
      const delivery = { kind: "EV-29", taskId: setup.taskId, refs: { automationId: automation.id }, occurrenceKey: `EV-29:${setup.taskId}:${automation.id}:2` } as never;
      const dao = new DrizzleNotificationRelevanceDao(setup.database);
      expect(await dao.isStillRelevant(delivery)).toBe(true);
      expect(await dao.isStillRelevant(delivery)).toBe(true);
      await setup.database.update(taskAutomations).set({ state: "running", revision: 3, pauseCode: null, pauseReason: null, pausedBy: null }).where(eq(taskAutomations.id, automation.id));
      expect(await dao.isStillRelevant(delivery)).toBe(false);
      await setup.database.update(taskAutomations).set({ state: "paused", revision: 4, pauseCode: "operator", pauseReason: "Pausada por Ana", pausedBy: setup.ownerId }).where(eq(taskAutomations.id, automation.id));
      expect(await dao.isStillRelevant(delivery)).toBe(false);
    } finally { await close(); }
  });
});
