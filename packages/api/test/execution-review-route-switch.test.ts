import { afterEach, describe, expect, it } from "vitest";
import { taskExecutionReviews } from "../src/infra/database/schema";
import { closeTaskFixture } from "./task-api-support";
import { switchWorld } from "./route-switch-choice-support";

afterEach(closeTaskFixture);

const CODEX_REVIEWER = { mode: "other" as const, choice: { agent: "codex" as const, model: "gpt-5-codex", effort: "high" } };

describe("execution review choice on the route switch", () => {
  it("V-04d links the chosen reviewer to the switched session and still applies the session model", async () => {
    const world = await switchWorld();
    await world.decide({ choice: { model: "sonnet", effort: "high" }, reviewer: CODEX_REVIEWER });
    const reviews = await world.setup.database.select().from(taskExecutionReviews);
    expect(reviews).toHaveLength(1);
    expect(reviews[0]).toMatchObject({ executionSessionId: world.session.id, taskId: world.setup.taskId, reviewerMode: "other", reviewerAgent: "codex", reviewerModel: "gpt-5-codex", reviewerEffort: "high", state: "implementing" });
    expect(await world.sessionRow()).toMatchObject({ model: "sonnet", effort: "high" });
  });

  it("V-04d records the same-model reviewer when the confirmation sends none, and nothing on a decline", async () => {
    const confirmed = await switchWorld();
    await confirmed.decide();
    expect((await confirmed.setup.database.select().from(taskExecutionReviews))[0]).toMatchObject({ executionSessionId: confirmed.session.id, reviewerMode: "same" });
  });

  it("V-04d does not record a reviewer when the switch is declined", async () => {
    const declined = await switchWorld();
    await declined.decide({ decision: "decline", reviewer: CODEX_REVIEWER });
    expect(await declined.setup.database.select().from(taskExecutionReviews)).toEqual([]);
  });

  it("V-04e refuses an invalid reviewer, keeps the switch pending and records nothing", async () => {
    const world = await switchWorld();
    const invalid = { mode: "other" as const, choice: { agent: "codex" as const, model: "gpt-4-codex", effort: "high" } };
    expect(await world.attempt({ choice: { model: "sonnet", effort: "high" }, reviewer: invalid })).toMatchObject({ code: "PRECONDITION_FAILED", message: "O modelo gpt-4-codex não está mais disponível no Codex. Troque o modelo da revisão.", cause: { reason: "model_unavailable" } });
    expect(await world.switchRow()).toMatchObject({ status: "pending", chosenModel: null });
    expect(await world.sessionRow()).toMatchObject({ model: "opus", effort: "max" });
    expect(await world.setup.database.select().from(taskExecutionReviews)).toEqual([]);
  });
});
