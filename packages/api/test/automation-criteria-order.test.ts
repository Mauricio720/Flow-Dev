import { afterEach, describe, expect, it, vi } from "vitest";
import { AutomationService } from "../src/application/services/automation/automationService";
import { CriteriaService } from "../src/application/services/terminal/criteriaService";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { directAutomationWorld } from "./automation-direct-world-support";

afterEach(async () => { vi.restoreAllMocks(); await closeTaskFixture(); await cleanupTerminalFolders(); });

describe("automation criteria start order", () => {
  it("V-08e validates the automation before approving the displayed criteria version", async () => {
    const world = await directAutomationWorld();
    const validate = vi.spyOn(AutomationService.prototype, "validateStart");
    const approve = vi.spyOn(CriteriaService.prototype, "decide");
    const start = vi.spyOn(AutomationService.prototype, "start");
    await world.approveAndStart();
    const calledAt = (spy: { mock: { invocationCallOrder: number[] } }) => spy.mock.invocationCallOrder[0]!;
    expect(calledAt(validate)).toBeLessThan(calledAt(approve));
    expect(calledAt(approve)).toBeLessThan(calledAt(start));
    expect(approve).toHaveBeenCalledWith(expect.objectContaining({ artifactVersion: 1, decision: "approve" }));
  });
});
