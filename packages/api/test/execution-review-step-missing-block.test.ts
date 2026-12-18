import { afterEach, describe, expect, it } from "vitest";
import { refusalPrompt } from "../src/application/services/execution-review/executionReviewPrompts";
import { reviewingWorld } from "./execution-review-step-support";
import { insertPendingRequest } from "./session-interaction-support";
import { closeTaskFixture } from "./task-api-support";

afterEach(closeTaskFixture);

describe("execution review step: a finished turn without a report", () => {
  it("B-09 refuses a finished turn with neither a block nor a question, once per turn", async () => {
    const world = await reviewingWorld();
    await world.answer(world.session.id, "Revisei tudo e está bom.");
    await world.finishTurn(world.session.id);
    await world.step.run();
    expect((await world.queuedOf(world.session.id)).map((message) => message.content)).toEqual([refusalPrompt("block_format")]);
    expect(world.log.entries.filter((entry) => entry.event === "execution_review.report_refused")).toHaveLength(1);
    await world.step.run();
    await world.deliver(world.session.id);
    await world.step.run();
    expect(await world.queuedOf(world.session.id)).toEqual([]);
    expect(await world.reviewRow()).toMatchObject({ state: "reviewing", round: 1 });
    await world.answer(world.session.id, "Sem bloco de novo.");
    await world.finishTurn(world.session.id);
    await world.step.run();
    expect(await world.queuedOf(world.session.id)).toHaveLength(1);
  });

  it("B-09 does not refuse a finished turn that ends with a pending question", async () => {
    const world = await reviewingWorld();
    await world.answer(world.session.id, "Qual versão devo conferir?");
    await insertPendingRequest({ setup: world.setup, sessionId: world.session.id }, "question");
    await world.finishTurn(world.session.id);
    await world.step.run();
    expect(await world.queuedOf(world.session.id)).toEqual([]);
  });
});
