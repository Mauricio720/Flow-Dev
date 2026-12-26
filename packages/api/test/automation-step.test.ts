import { afterEach, describe, expect, it } from "vitest";
import { automationRequestKey } from "../src/application/services/automation/automationRequestKeys";
import { composedStepWorld, onReservation } from "./automation-composed-step-support";
import { automationRow } from "./automation-engine-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

describe("automation step", () => {
  it("V-07a reserves one sequence before invoking the next stage", async () => {
    const world = await composedStepWorld({ stage: "review" });
    await world.step.run();
    const requestKey = automationRequestKey({ automationId: world.automation.id, sequence: 1 });
    expect(await automationRow(world)).toMatchObject({ sequence: 1, revision: world.automation.revision + 1 });
    expect(await world.cycles()).toMatchObject([{ kind: "review", requestKey }]);
  });

  it("V-07a reserves one sequence before invoking the next stage even when the service then fails", async () => {
    const world = await composedStepWorld({ stage: "review" });
    await onReservation(world, "create function flow_refuse() returns trigger language plpgsql as 'begin raise exception ''cycle refused''; end'; create trigger flow_refuse before insert on task_review_cycles for each row execute function flow_refuse()");
    await world.step.run();
    expect(await automationRow(world)).toMatchObject({ sequence: 1, stageRetries: 1, state: "running" });
    expect(await world.cycles()).toEqual([]);
  });

  it("V-11f does not advance an automation owned by another machine", async () => {
    const world = await composedStepWorld({ stage: "review", hostId: "remote-host" });
    await world.step.run();
    expect(await automationRow(world)).toMatchObject({ sequence: 0, revision: world.automation.revision });
    expect(await world.cycles()).toEqual([]);
  });
});
