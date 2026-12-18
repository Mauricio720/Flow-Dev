import { afterEach, describe, expect, it, vi } from "vitest";
import { DrizzleSessionMessageDao } from "../src/infra/database/dao/terminal/drizzleSessionMessageDao";
import { blockedWorld, DECIDED_AT } from "./execution-review-decide-support";
import { closeTaskFixture } from "./task-api-support";

afterEach(async () => { vi.restoreAllMocks(); await closeTaskFixture(); });

const GUIDANCE = "use o dublê de e-mail dos testes";
const OTHER_REVIEWER = { mode: "other", agent: "codex", model: "gpt-5", effort: "high" } as const;

describe("ExecutionReviewService", () => {
  it("V-08a accepts a blocked review, records who and when, and asks to end both sessions", async () => {
    const world = await blockedWorld(OTHER_REVIEWER);
    const requestKey = crypto.randomUUID();
    const record = await world.service.accept(world.scope({ requestKey }));
    expect(record).toMatchObject({ state: "accepted", decidedByUserId: world.setup.ownerId, decidedByName: "Member", decidedAt: DECIDED_AT, decisionRequestKey: requestKey, guidance: null });
    const ended = (await world.sessionRows()).filter((session) => session.endRequestedAt !== null).map((session) => session.id);
    expect(ended.sort()).toEqual([world.session.id, world.reviewerSession!.id].sort());
    expect(world.log.events("info")).toContain("execution_review.accepted");
  });

  it("V-08b guides a blocked review: state fixing, guidance stored and one message to the execution session", async () => {
    const world = await blockedWorld();
    const record = await world.service.guide({ ...world.scope(), guidance: GUIDANCE });
    expect(record).toMatchObject({ state: "fixing", guidance: GUIDANCE, decidedByUserId: world.setup.ownerId, decidedAt: DECIDED_AT });
    const messages = (await world.userMessages()).filter((message) => message.role === "user");
    expect(messages).toHaveLength(1);
    expect(messages[0]!.content).toContain(`Orientação da operadora:\n${GUIDANCE}`);
    expect(messages[0]!.content).toContain("docs/specs/aviso/revisao.md");
    expect((await world.sessionRows()).filter((session) => session.endRequestedAt !== null)).toEqual([]);
    expect(world.log.events("info")).toContain("execution_review.guided");
  });

  it("V-08b rolls the decision back when the guidance cannot be queued", async () => {
    const world = await blockedWorld();
    const clash = crypto.randomUUID();
    await new DrizzleSessionMessageDao(world.setup.database).insertUserMessage({ sessionId: world.session.id, content: "Anterior", requestKey: clash });
    vi.spyOn(globalThis.crypto, "randomUUID").mockReturnValue(clash);
    await expect(world.service.guide({ ...world.scope({ requestKey: "11111111-1111-4111-8111-111111111111" }), guidance: GUIDANCE })).rejects.toThrow();
    vi.restoreAllMocks();
    expect(await world.stored()).toMatchObject({ state: "blocked", guidance: null, decidedByUserId: null, decidedAt: null, decisionRequestKey: null });
    expect((await world.userMessages()).map((message) => message.content)).toEqual(["Anterior"]);
  });

  it("V-08c answers a repeated request key with the original result and writes once", async () => {
    const world = await blockedWorld();
    const input = world.scope();
    const first = await world.service.accept(input);
    const second = await world.service.accept(input);
    expect(second).toEqual(first);
    expect(world.log.events("info").filter((event) => event === "execution_review.accepted")).toHaveLength(1);
  });

  it("V-08d refuses another key after the decision and any decision while reviewing", async () => {
    const world = await blockedWorld();
    await world.service.accept(world.scope());
    await expect(world.service.accept(world.scope())).rejects.toMatchObject({ reason: "execution_review_decided" });
    await expect(world.service.guide({ ...world.scope(), guidance: GUIDANCE })).rejects.toMatchObject({ reason: "execution_review_decided" });
    const reviewing = await blockedWorld();
    await reviewing.setState("reviewing", 1);
    await expect(reviewing.service.accept(reviewing.scope())).rejects.toMatchObject({ reason: "execution_review_decided" });
    expect(await reviewing.stored()).toMatchObject({ state: "reviewing", decidedByUserId: null });
  });

  it("V-08e denies a reader and an owner without operation, writing nothing", async () => {
    const world = await blockedWorld();
    world.operators.add(world.setup.readerId);
    await expect(world.service.accept(world.scope({ actorId: world.setup.readerId }))).rejects.toMatchObject({ reason: "session_control_denied" });
    world.operators.delete(world.setup.ownerId);
    await expect(world.service.guide({ ...world.scope(), guidance: GUIDANCE })).rejects.toMatchObject({ reason: "session_control_denied" });
    expect(await world.stored()).toMatchObject({ state: "blocked", decidedByUserId: null });
    expect(await world.userMessages()).toEqual([]);
  });
});
