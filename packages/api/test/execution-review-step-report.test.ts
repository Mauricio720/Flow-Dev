import { afterEach, describe, expect, it } from "vitest";
import { refusalPrompt } from "../src/application/services/execution-review/executionReviewPrompts";
import { REPORT_PATH } from "./execution-review-support";
import { BLOCK, PENDING_REPORT, reviewingWorld, stepWorld } from "./execution-review-step-support";
import { insertPendingRequest } from "./session-interaction-support";
import { closeTaskFixture } from "./task-api-support";

afterEach(closeTaskFixture);

describe("execution review step: reading the report", () => {
  it("V-02c refuses a block that points to a report file that does not exist", async () => {
    const world = await reviewingWorld();
    await world.answer(world.session.id, BLOCK);
    await world.step.run();
    const queued = await world.queuedOf(world.session.id);
    expect(queued.map((message) => message.content)).toEqual([refusalPrompt("missing_file")]);
    expect(await world.dao.listRounds(world.review.id)).toEqual([]);
    expect(await world.reviewRow()).toMatchObject({ state: "reviewing", round: 1 });
    expect(world.log.entries.find((entry) => entry.event === "execution_review.report_refused")?.fields).toMatchObject({ reason: "missing_file", reviewId: world.review.id, round: 1 });
  });

  it("V-02c refuses a block without the path and a path outside the criteria folder", async () => {
    const world = await reviewingWorld();
    await world.answer(world.session.id, "Pronto.\n\n```flow-dev-revisao-da-execucao\nsem caminho\n```");
    await world.step.run();
    expect((await world.queuedOf(world.session.id)).map((message) => message.content)).toEqual([refusalPrompt("block_format")]);
    await world.deliver(world.session.id);
    await world.answer(world.session.id, "```flow-dev-revisao-da-execucao\narquivo: docs/specs/outra/revisao.md\n```");
    await world.step.run();
    expect((await world.queuedOf(world.session.id)).map((message) => message.content)).toEqual([refusalPrompt("path_outside")]);
    expect(await world.dao.listRounds(world.review.id)).toEqual([]);
  });

  it("V-02c refuses a report whose verdict cannot be read", async () => {
    const world = await reviewingWorld();
    world.files.set(REPORT_PATH, "# Revisão\n\nTudo certo.\n");
    await world.answer(world.session.id, BLOCK);
    await world.step.run();
    expect((await world.queuedOf(world.session.id)).map((message) => message.content)).toEqual([refusalPrompt("unreadable_verdict")]);
    expect(await world.dao.listRounds(world.review.id)).toEqual([]);
  });

  it("V-02d refuses the same report version again after a recorded round", async () => {
    const world = await reviewingWorld();
    world.files.set(REPORT_PATH, PENDING_REPORT);
    await world.answer(world.session.id, BLOCK);
    await world.step.run();
    expect(await world.reviewRow()).toMatchObject({ state: "fixing", round: 1 });
    await world.deliver(world.session.id);
    await world.step.run();
    expect(await world.reviewRow()).toMatchObject({ state: "reviewing", round: 2 });
    await world.deliver(world.session.id);
    await world.answer(world.session.id, BLOCK);
    await world.step.run();
    expect((await world.queuedOf(world.session.id)).map((message) => message.content)).toEqual([refusalPrompt("repeated_version")]);
    expect(await world.dao.listRounds(world.review.id)).toHaveLength(1);
    expect(await world.reviewRow()).toMatchObject({ state: "reviewing", round: 2 });
  });

  it("V-06e keeps reviewing when the session asks a question instead of reporting", async () => {
    const world = await reviewingWorld();
    await world.answer(world.session.id, "Qual versão dos critérios devo conferir?");
    await insertPendingRequest({ setup: world.setup, sessionId: world.session.id }, "question");
    await world.setStatus(world.session.id, "asking");
    await world.step.run();
    expect(await world.queuedOf(world.session.id)).toEqual([]);
    expect(await world.dao.listRounds(world.review.id)).toEqual([]);
    expect(await world.reviewRow()).toMatchObject({ state: "reviewing", round: 1 });
  });

  it("V-06e waits while the review request is still queued", async () => {
    const world = await stepWorld();
    await world.step.run();
    world.files.set(REPORT_PATH, PENDING_REPORT);
    await world.answer(world.session.id, BLOCK);
    await world.step.run();
    expect(await world.dao.listRounds(world.review.id)).toEqual([]);
  });
});
