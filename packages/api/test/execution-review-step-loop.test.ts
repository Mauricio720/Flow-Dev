import { eq } from "drizzle-orm";
import { afterEach, describe, expect, it } from "vitest";
import { fixRequestPrompt } from "../src/application/services/execution-review/executionReviewPrompts";
import { taskTerminalSessions } from "../src/infra/database/schema";
import { REPORT_PATH } from "./execution-review-support";
import { APPROVED_REPORT, BLOCKED_REPORT, BLOCK, PENDING_REPORT, stepWorld } from "./execution-review-step-support";
import { closeTaskFixture } from "./task-api-support";

afterEach(closeTaskFixture);

async function roundOneAnswered(report: string) {
  const world = await stepWorld();
  await world.step.run();
  await world.deliver(world.session.id);
  world.files.set(REPORT_PATH, report);
  await world.answer(world.session.id, BLOCK);
  return world;
}

describe("execution review loop", () => {
  it("V-06b records a pending round, asks the execution to fix and reviews again after its turn", async () => {
    const world = await roundOneAnswered(PENDING_REPORT);
    await world.step.run();
    expect(await world.reviewRow()).toMatchObject({ state: "fixing", round: 1 });
    expect(await world.dao.listRounds(world.review.id)).toMatchObject([{ round: 1, verdict: "pending", fulfilled: 3, pending: 1, blocked: 0, reportVersion: 1 }]);
    const queued = await world.queuedOf(world.session.id);
    expect(queued.map((message) => message.content)).toEqual([fixRequestPrompt({ round: 1, reportPath: REPORT_PATH })]);
    expect(world.log.events("info")).toContain("execution_review.round_recorded");
    await world.deliver(world.session.id);
    await world.finishTurn(world.session.id);
    await world.step.run();
    expect(await world.reviewRow()).toMatchObject({ state: "reviewing", round: 2 });
    expect((await world.queuedOf(world.session.id))[0]!.content).toContain("Confira as correções da rodada anterior");
  });

  it("V-06b keeps asking for fixes at round 50 without a round limit", async () => {
    const world = await stepWorld();
    await world.setState("reviewing", 50);
    world.files.set(REPORT_PATH, PENDING_REPORT);
    await world.answer(world.session.id, BLOCK);
    await world.step.run();
    expect(await world.reviewRow()).toMatchObject({ state: "fixing", round: 50 });
    expect((await world.queuedOf(world.session.id)).map((message) => message.content)).toEqual([fixRequestPrompt({ round: 50, reportPath: REPORT_PATH })]);
  });

  it("V-06c approves a round with every criterion fulfilled and asks to end the execution session", async () => {
    const world = await roundOneAnswered(APPROVED_REPORT);
    await world.step.run();
    expect(await world.reviewRow()).toMatchObject({ state: "approved", round: 1 });
    expect(await world.dao.listRounds(world.review.id)).toMatchObject([{ verdict: "approved", fulfilled: 4, pending: 0, blocked: 0 }]);
    const [session] = await world.setup.database.select({ endRequestedAt: taskTerminalSessions.endRequestedAt }).from(taskTerminalSessions).where(eq(taskTerminalSessions.id, world.session.id));
    expect(session?.endRequestedAt).toEqual(world.clock.now());
    expect(await world.queuedOf(world.session.id)).toEqual([]);
    expect(world.log.events("info")).toContain("execution_review.approved");
  });

  it("V-06c blocks a round with a blocked criterion without queueing anything", async () => {
    const world = await roundOneAnswered(BLOCKED_REPORT);
    await world.step.run();
    expect(await world.reviewRow()).toMatchObject({ state: "blocked", round: 1 });
    expect(await world.dao.listRounds(world.review.id)).toMatchObject([{ verdict: "blocked", fulfilled: 3, pending: 0, blocked: 1 }]);
    expect(await world.queuedOf(world.session.id)).toEqual([]);
    const [session] = await world.setup.database.select({ endRequestedAt: taskTerminalSessions.endRequestedAt }).from(taskTerminalSessions).where(eq(taskTerminalSessions.id, world.session.id));
    expect(session?.endRequestedAt).toBeNull();
    expect(world.log.events("info")).toContain("execution_review.blocked");
    await world.step.run();
    expect(await world.reviewRow()).toMatchObject({ state: "blocked", round: 1 });
  });

  it("V-06c corrects the report verdict when the declared line approves but a criterion is pending", async () => {
    const world = await roundOneAnswered(PENDING_REPORT.replace("veredito: pendente", "veredito: aprovada"));
    await world.step.run();
    expect(await world.reviewRow()).toMatchObject({ state: "fixing" });
  });
});
