import { eq } from "drizzle-orm";
import { afterEach, describe, expect, it } from "vitest";
import { automationRequestKey } from "../src/application/services/automation/automationRequestKeys";
import { taskPublications, taskReviewCycles, taskTerminalSessions } from "../src/infra/database/schema";
import { createWorkCodeService } from "../src/infra/workCodeComposition";
import { automatedBlockedReview } from "./automation-blocked-review-support";
import { approvedDirectWorld } from "./automation-direct-full-support";
import { HOME_MACHINE } from "./automation-world-support";
import { closeTaskFixture } from "./task-api-support";

describe("automation direct execution journey", () => {
  it("V-08g skips plan review and reaches publication after the execution review", async () => {
    const world = await approvedDirectWorld();
    const { database, taskId } = world.setup;
    await world.step.run();
    expect(await world.cycles()).toMatchObject([{ kind: "regression" }]);
    const codeTree = await createWorkCodeService(database, HOME_MACHINE).current({ taskId, projectId: world.setup.project.id });
    await database.update(taskReviewCycles).set({ state: "approved", codeTree, pendingAction: null, pendingBy: null, pendingAt: null, endedAt: new Date() });
    await database.update(taskTerminalSessions).set({ status: "ended" }).where(eq(taskTerminalSessions.id, world.session.id));
    await world.step.run();
    const [publication] = await world.publications();
    expect(publication).toMatchObject({ requestKey: automationRequestKey({ automationId: (await world.automation()).id, sequence: 2 }) });
    await database.update(taskPublications).set({ state: "opened", prUrl: "https://github.com/acme/private/pull/8", finishedAt: new Date() });
    await database.update(taskTerminalSessions).set({ status: "ended" }).where(eq(taskTerminalSessions.taskId, taskId));
    await world.step.run();
    expect(await world.automation()).toMatchObject({ state: "completed", publicationId: publication!.id });
    expect((await world.cycles()).map((cycle) => cycle.kind)).toEqual(["regression"]);
  });
});

const PAUSED_AT_LIMIT = { state: "paused", stage: "execution", pauseCode: "round_limit" };

afterEach(closeTaskFixture);

describe("automation follows the decision made on the execution review card", () => {
  it("V-08b resumes while the guided correction runs and does not pause again", async () => {
    const world = await automatedBlockedReview();
    await world.step.run();
    expect(await world.automation()).toMatchObject(PAUSED_AT_LIMIT);
    await world.service.guide({ ...world.scope(), guidance: "use o dublê de e-mail dos testes" });
    await world.step.run();
    await world.step.run();
    const resumed = await world.automation();
    expect(resumed).toMatchObject({ state: "running", stage: "execution", pauseCode: null });
    await world.step.run();
    expect((await world.automation()).revision).toBe(resumed.revision);
  });

  it("V-08h leaves the execution stage after the pending items are accepted", async () => {
    const world = await automatedBlockedReview();
    await world.step.run();
    expect(await world.automation()).toMatchObject(PAUSED_AT_LIMIT);
    await world.service.accept(world.scope());
    await world.step.run();
    expect((await world.automation()).state).toBe("running");
    await world.step.run();
    expect((await world.automation()).stage).toBe("regression");
  });

  it("V-08i pauses on a blocked criterion and resumes after the guidance", async () => {
    const world = await automatedBlockedReview("blocked");
    await world.step.run();
    expect(await world.automation()).toMatchObject({ state: "paused", stage: "execution", pauseCode: "criteria_blocked" });
    await world.service.guide({ ...world.scope(), guidance: "use o dublê de e-mail dos testes" });
    await world.step.run();
    expect(await world.automation()).toMatchObject({ state: "running", stage: "execution", pauseCode: null });
  });
});
