import { eq } from "drizzle-orm";
import { afterEach, describe, expect, it } from "vitest";
import { taskTerminalSessions } from "../src/infra/database/schema";
import { CRITERIA_CONTENT, CRITERIA_PATH, REPORT_PATH } from "./execution-review-support";
import { stepWorld } from "./execution-review-step-support";
import { closeTaskFixture } from "./task-api-support";

afterEach(closeTaskFixture);

describe("execution review step: starting a round", () => {
  it("V-06a asks the execution session itself for the review, without opening a session", async () => {
    const world = await stepWorld();
    await world.step.run();
    expect(await world.reviewRow()).toMatchObject({ state: "reviewing", round: 1 });
    const queued = await world.queuedOf(world.session.id);
    expect(queued).toHaveLength(1);
    expect(queued[0]!.content).toContain(`\`${CRITERIA_PATH}\` (versão 1`);
    expect(queued[0]!.content).toContain(CRITERIA_CONTENT);
    expect(queued[0]!.content).toContain(`arquivo: ${REPORT_PATH}`);
    expect(queued[0]!.content).not.toContain("Confira as correções da rodada anterior");
    expect(await world.sessionsOf()).toHaveLength(1);
    expect(world.launches).toEqual([]);
    expect(world.log.events("info")).toContain("execution_review.round_started");
    expect(world.log.entries.find((entry) => entry.event === "execution_review.round_started")?.fields).toMatchObject({ taskId: world.setup.taskId, sessionId: world.session.id, reviewId: world.review.id, round: 1 });
  });

  it("V-06a does not start a second round on the next tick while reviewing", async () => {
    const world = await stepWorld();
    await world.step.run();
    await world.step.run();
    expect(await world.reviewRow()).toMatchObject({ state: "reviewing", round: 1 });
    expect(await world.queuedOf(world.session.id)).toHaveLength(1);
  });

  it("V-06d stops looping when the operator ended the execution session while fixing", async () => {
    const world = await stepWorld();
    await world.setState("fixing", 1);
    await world.setStatus(world.session.id, "ended");
    await world.step.run();
    await world.step.run();
    expect(await world.reviewRow()).toMatchObject({ state: "fixing", round: 1 });
    expect(await world.queuedOf(world.session.id)).toEqual([]);
    const [session] = await world.setup.database.select({ status: taskTerminalSessions.status }).from(taskTerminalSessions).where(eq(taskTerminalSessions.id, world.session.id));
    expect(session?.status).toBe("ended");
  });
});
