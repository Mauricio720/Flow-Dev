import { afterEach, describe, expect, it } from "vitest";
import { OTHER_REVIEWER, stepWorld } from "./execution-review-step-support";
import { closeTaskFixture } from "./task-api-support";

afterEach(closeTaskFixture);

async function reviewerOpenWorld() {
  const world = await stepWorld(OTHER_REVIEWER);
  await world.step.run();
  const reviewerId = (await world.reviewRow()).reviewerSessionId!;
  await world.finishTurn(reviewerId);
  return { world, reviewerId };
}

const endRequestOf = async (world: Awaited<ReturnType<typeof stepWorld>>, sessionId: string) => (await world.sessionsOf()).find((session) => session.id === sessionId)!.endRequestedAt;

describe("execution review step: the execution session ended mid-review", () => {
  it("asks the other-model reviewer session to end and leaves the review as it was", async () => {
    const { world, reviewerId } = await reviewerOpenWorld();
    await world.setStatus(world.session.id, "ended");
    await world.step.run();
    expect(await endRequestOf(world, reviewerId)).toBeInstanceOf(Date);
    expect(await world.reviewRow()).toMatchObject({ state: "reviewing", round: 1 });
    expect(world.launches).toHaveLength(1);
  });

  it("keeps the reviewer while the execution session is still open", async () => {
    const { world, reviewerId } = await reviewerOpenWorld();
    await world.step.run();
    expect(await endRequestOf(world, reviewerId)).toBeNull();
  });

  it("does not reopen a reviewer on later ticks once it was asked to end", async () => {
    const { world } = await reviewerOpenWorld();
    await world.setStatus(world.session.id, "ended");
    await world.step.run();
    await world.step.run();
    expect(world.launches).toHaveLength(1);
  });
});
