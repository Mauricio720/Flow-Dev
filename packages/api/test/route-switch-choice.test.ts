import { afterEach, describe, expect, it } from "vitest";
import { ROUTE_SWITCH_CONFIRMED_MESSAGE, ROUTE_SWITCH_DECLINED_MESSAGE } from "../src/application/services/terminal/terminalPromptCopy";
import { DrizzleTerminalExecutionDao } from "../src/infra/database/dao/terminal/drizzleTerminalExecutionDao";
import { DrizzleSessionMessageDao } from "../src/infra/database/dao/terminal/drizzleSessionMessageDao";
import { closeTaskFixture } from "./task-api-support";
import { switchWorld } from "./route-switch-choice-support";

afterEach(closeTaskFixture);

describe("route switch confirmation with model and effort", () => {
  it("V-07a stores the previous and new choice, updates the same session and queues the message", async () => {
    const world = await switchWorld();
    const result = await world.decide({ choice: { model: "sonnet", effort: "high" } });
    expect(result.proposal).toMatchObject({ state: "confirmed", previousModel: "opus", previousEffort: "max", chosenModel: "sonnet", chosenEffort: "high" });
    expect(await world.switchRow()).toMatchObject({ status: "confirmed", previousModel: "opus", previousEffort: "max", chosenModel: "sonnet", chosenEffort: "high" });
    expect(await world.sessionRow()).toMatchObject({ id: world.session.id, agent: "claude", model: "sonnet", effort: "high" });
    expect((await world.messages()).map((row) => [row.role, row.content])).toEqual([["user", ROUTE_SWITCH_CONFIRMED_MESSAGE]]);
    const history = await new DrizzleTerminalExecutionDao(world.setup.database).sessionsOf(world.setup.taskId);
    expect(history.find((session) => session.id === world.session.id)).toMatchObject({ switchedTo: "direct_execution", switchChoice: { previousModel: "opus", previousEffort: "max", chosenModel: "sonnet", chosenEffort: "high" } });
  });

  it("V-07b refuses a Codex model that left the catalog and keeps everything pending", async () => {
    const world = await switchWorld({ agent: "codex", model: "gpt-5-codex", effort: "high" });
    expect(await world.attempt({ choice: { model: "gpt-4-codex", effort: "high" } })).toMatchObject({ code: "PRECONDITION_FAILED", message: "O modelo gpt-4-codex não está mais disponível no Codex. Troque o modelo da sessão.", cause: { reason: "model_unavailable" } });
    expect(await world.switchRow()).toMatchObject({ status: "pending", chosenModel: null });
    expect(await world.sessionRow()).toMatchObject({ model: "gpt-5-codex", effort: "high" });
    expect(await world.messages()).toEqual([]);
  });

  it.each([[{ agent: "claude", model: "opus", effort: "max" }, { model: "sonnet", effort: "turbo" }], [{ agent: "codex", model: "gpt-5-codex", effort: "high" }, { model: "gpt-5-codex", effort: "max" }]])("V-07b refuses an invalid effort %#", async (session, choice) => {
    const world = await switchWorld(session);
    expect(await world.attempt({ choice })).toMatchObject({ cause: { reason: "choice_invalid" } });
    expect(await world.switchRow()).toMatchObject({ status: "pending" });
    expect(await world.sessionRow()).toMatchObject({ model: session.model, effort: session.effort });
  });

  it.each([undefined, { model: "opus", effort: "max" }])("V-07d keeps the current choice when confirming with %o", async (choice) => {
    const world = await switchWorld();
    await world.decide(choice ? { choice } : {});
    expect(await world.switchRow()).toMatchObject({ status: "confirmed", previousModel: "opus", previousEffort: "max", chosenModel: "opus", chosenEffort: "max" });
    expect(await world.sessionRow()).toMatchObject({ model: "opus", effort: "max" });
  });

  it("V-07d rolls back the switch and the session choice when the message cannot be queued", async () => {
    const world = await switchWorld();
    await new DrizzleSessionMessageDao(world.setup.database).insertUserMessage({ sessionId: world.session.id, content: "Anterior", requestKey: world.input.requestKey });
    expect(await world.attempt({ choice: { model: "sonnet", effort: "high" } })).not.toBeNull();
    expect(await world.switchRow()).toMatchObject({ status: "pending", previousModel: null, chosenModel: null });
    expect(await world.sessionRow()).toMatchObject({ model: "opus", effort: "max" });
  });

  it("V-11e a decline ignores the choice and keeps the model and the spec message", async () => {
    const world = await switchWorld();
    const result = await world.decide({ decision: "decline", choice: { model: "sonnet", effort: "high" } });
    expect(result.proposal).toMatchObject({ state: "declined", previousModel: null, chosenModel: null });
    expect(await world.sessionRow()).toMatchObject({ model: "opus", effort: "max" });
    expect((await world.messages()).map((row) => row.content)).toEqual([ROUTE_SWITCH_DECLINED_MESSAGE]);
  });
});
