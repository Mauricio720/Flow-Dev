import { afterEach, describe, expect, it } from "vitest";
import { REPORT_PATH } from "./execution-review-support";
import { APPROVED_REPORT, BLOCK, OTHER_REVIEWER, roundOneFixed, stepWorld } from "./execution-review-step-support";
import { closeTaskFixture } from "./task-api-support";

afterEach(closeTaskFixture);

describe("execution review step: another model reviews", () => {
  it("V-07a opens a review session with the chosen agent and the request as the initial prompt", async () => {
    const world = await stepWorld(OTHER_REVIEWER);
    await world.step.run();
    expect(world.launches).toHaveLength(1);
    expect(world.launches[0]).toMatchObject({ purpose: "execution_review", choice: { agent: "codex", model: "gpt-5", effort: "high" }, taskId: world.setup.taskId });
    expect(world.launches[0]!.prompt).toContain(`arquivo: ${REPORT_PATH}`);
    const row = await world.reviewRow();
    expect(row).toMatchObject({ state: "reviewing", round: 1 });
    const sessions = await world.sessionsOf();
    expect(sessions.map((session) => session.purpose).sort()).toEqual(["execution_review", "route"]);
    expect(sessions.find((session) => session.purpose === "execution_review")?.id).toBe(row.reviewerSessionId);
    expect(await world.queuedOf(world.session.id)).toEqual([]);
  });

  it("V-07a does not open a second session on the next tick", async () => {
    const world = await stepWorld(OTHER_REVIEWER);
    await world.step.run();
    await world.step.run();
    expect(world.launches).toHaveLength(1);
  });

  it("V-07b reuses the live review session in round 2 by queueing the request to it", async () => {
    const { world, reviewerId } = await roundOneFixed();
    await world.step.run();
    expect(await world.reviewRow()).toMatchObject({ state: "reviewing", round: 2, reviewerSessionId: reviewerId });
    expect(world.launches).toHaveLength(1);
    const queued = await world.queuedOf(reviewerId);
    expect(queued).toHaveLength(1);
    expect(queued[0]!.content).toContain("Confira as correções da rodada anterior");
    expect(await world.queuedOf(world.session.id)).toEqual([]);
  });

  it("V-07c opens a new review session with the same choice when the previous one ended, and ends both on approval", async () => {
    const { world, reviewerId } = await roundOneFixed();
    await world.setStatus(reviewerId, "ended");
    await world.step.run();
    expect(world.launches).toHaveLength(2);
    expect(world.launches[1]).toMatchObject({ choice: { agent: "codex", model: "gpt-5", effort: "high" } });
    const row = await world.reviewRow();
    expect(row).toMatchObject({ state: "reviewing", round: 2 });
    expect(row.reviewerSessionId).not.toBe(reviewerId);
    await world.finishTurn(row.reviewerSessionId!);
    world.files.set(REPORT_PATH, APPROVED_REPORT);
    await world.answer(row.reviewerSessionId!, BLOCK);
    await world.step.run();
    expect(await world.reviewRow()).toMatchObject({ state: "approved", round: 2 });
    const ended = (await world.sessionsOf()).filter((session) => session.endRequestedAt !== null).map((session) => session.id);
    expect(ended.sort()).toEqual([world.session.id, row.reviewerSessionId!].sort());
  });

  it("V-07d keeps reviewing without opening anything when the review session was interrupted", async () => {
    const { world, reviewerId } = await roundOneFixed();
    await world.step.run();
    await world.setStatus(reviewerId, "interrupted");
    await world.step.run();
    await world.step.run();
    expect(world.launches).toHaveLength(1);
    expect(await world.reviewRow()).toMatchObject({ state: "reviewing", round: 2, reviewerSessionId: reviewerId });
  });
});
