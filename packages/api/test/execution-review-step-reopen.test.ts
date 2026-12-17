import { afterEach, describe, expect, it } from "vitest";
import { roundOneFixed } from "./execution-review-step-support";
import { closeTaskFixture } from "./task-api-support";

afterEach(closeTaskFixture);

describe("execution review step: reopening the review session", () => {
  it("V-07e retries opening the review session of the current round after a failed opening", async () => {
    const { world, reviewerId } = await roundOneFixed();
    await world.setStatus(reviewerId, "ended");
    world.launchFailures.remaining = 1;
    await world.step.run();
    await world.step.run();
    expect(world.launches).toHaveLength(3);
    expect(world.launches[2]).toMatchObject({ choice: { agent: "codex", model: "gpt-5", effort: "high" } });
    const row = await world.reviewRow();
    expect(row).toMatchObject({ state: "reviewing", round: 2 });
    expect(row.reviewerSessionId).not.toBe(reviewerId);
    expect(row.reviewerSessionId).not.toBeNull();
    await world.step.run();
    expect(world.launches).toHaveLength(3);
  });

  it("V-07f opens a new review session with the same choice when the current one ended in the middle of the round", async () => {
    const { world, reviewerId } = await roundOneFixed();
    await world.step.run();
    expect(await world.reviewRow()).toMatchObject({ round: 2, reviewerSessionId: reviewerId });
    await world.setStatus(reviewerId, "ended");
    await world.step.run();
    expect(world.launches).toHaveLength(2);
    expect(world.launches[1]).toMatchObject({ choice: { agent: "codex", model: "gpt-5", effort: "high" } });
    expect(world.launches[1]!.prompt).toContain("Confira as correções da rodada anterior");
    const row = await world.reviewRow();
    expect(row).toMatchObject({ state: "reviewing", round: 2 });
    expect(row.reviewerSessionId).not.toBe(reviewerId);
    await world.step.run();
    expect(world.launches).toHaveLength(2);
  });
});
