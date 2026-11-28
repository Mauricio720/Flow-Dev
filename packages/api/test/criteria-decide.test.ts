import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { criteriaState } from "../src/application/services/tasks/criteriaRules";
import { taskTerminalSessions } from "../src/infra/database/schema";
import { DrizzleSessionMessageDao } from "../src/infra/database/dao/terminal/drizzleSessionMessageDao";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { CRITERIA_PATH, PROPOSED_AT, writeCriteria } from "./criteria-support";
import { pendingCriteriaWorld } from "./criteria-decide-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

const ADJUSTMENT = "inclua o caso de e-mail inválido";

describe("CriteriaService.decide", () => {
  it("V-04c records the adjustment and the rewritten file becomes a new v2 proposal", async () => {
    const world = await pendingCriteriaWorld();
    await world.decide({ decision: "adjust", adjustment: ADJUSTMENT });
    expect(await world.stored()).toMatchObject({ status: "adjust_requested", adjustment: ADJUSTMENT, decidedByUserId: world.setup.ownerId, decidedByName: "Ana", decidedAt: PROPOSED_AT });
    const [message] = await world.userMessages();
    expect(message!.content).toContain(ADJUSTMENT);
    expect(message!.content).toContain(`Ajuste ${CRITERIA_PATH}`);
    await writeCriteria(world.checkout, "# Critérios v2\n- CA-02 E-mail inválido.\n");
    const second = await world.propose();
    expect(second.kind).toBe("proposed");
    expect(await world.dao.findById((second as { criteriaId: string }).criteriaId)).toMatchObject({ status: "pending", artifactVersion: 2 });
  });

  it("V-04d approves with authorship and enqueues one implementation message in the same transaction", async () => {
    const world = await pendingCriteriaWorld();
    const requestKey = crypto.randomUUID();
    const result = await world.decide({ requestKey });
    const messages = await world.userMessages();
    expect(result).toMatchObject({ outcome: "decided", record: { status: "approved", decidedByUserId: world.setup.ownerId, decidedAt: PROPOSED_AT, decisionRequestKey: requestKey } });
    expect(messages.map((row) => [row.requestKey, row.content.startsWith("/flow-dev:direct-executor"), row.content.includes(CRITERIA_PATH)])).toEqual([[requestKey, true, true]]);
    expect(world.entries).toContainEqual({ event: "criteria.decided", fields: { criteriaId: world.criteriaId, sessionId: world.session.id, decision: "approve", actorId: world.setup.ownerId, version: 1 } });
  });

  it("V-04f rolls back the decision when the message cannot be enqueued", async () => {
    const world = await pendingCriteriaWorld();
    const requestKey = crypto.randomUUID();
    await new DrizzleSessionMessageDao(world.setup.database).insertUserMessage({ sessionId: world.session.id, content: "Anterior", requestKey });
    await expect(world.decide({ requestKey })).rejects.toThrow("criteria_message_conflict");
    expect(await world.stored()).toMatchObject({ status: "pending", decidedByUserId: null, decidedAt: null });
    expect((await world.userMessages()).map((row) => row.content)).toEqual(["Anterior"]);
  });

  it("V-06g a capture of the same path by another session does not make v1 stale", async () => {
    const world = await pendingCriteriaWorld();
    const other = await world.newSession();
    await writeCriteria(world.checkout, "# Outra sessão\n");
    await world.capture(other.id, CRITERIA_PATH);
    expect((await world.decide({ version: 1 })).record).toMatchObject({ status: "approved", artifactVersion: 1 });
  });

  it("V-06a refuses v1 after the same session captured a newer version and keeps the card", async () => {
    const world = await pendingCriteriaWorld();
    await writeCriteria(world.checkout, "# Regravado na mesma sessão\n");
    await world.capture(world.session.id, CRITERIA_PATH);
    await expect(world.decide({ version: 1 })).rejects.toMatchObject({ reason: "criteria_changed" });
    expect(await world.stored()).toMatchObject({ status: "pending", artifactVersion: 1 });
    expect(await world.userMessages()).toEqual([]);
  });

  it("V-06b, V-06c refuses a second decision and replays the same key", async () => {
    const world = await pendingCriteriaWorld();
    const requestKey = crypto.randomUUID();
    const first = await world.decide({ requestKey });
    expect(await world.decide({ requestKey })).toEqual({ ...first, outcome: "replayed" });
    await expect(world.decide({ decision: "adjust", adjustment: ADJUSTMENT })).rejects.toMatchObject({ reason: "criteria_decided" });
    expect(await world.userMessages()).toHaveLength(1);
  });

  it("V-06e lets only one of two concurrent decisions win", async () => {
    const world = await pendingCriteriaWorld();
    const results = await Promise.allSettled([world.decide(), world.decide({ decision: "adjust", adjustment: ADJUSTMENT })]);
    expect(results.map((result) => result.status).sort()).toEqual(["fulfilled", "rejected"]);
    expect(results.find((result) => result.status === "rejected")).toMatchObject({ reason: { reason: "criteria_decided" } });
    expect(await world.userMessages()).toHaveLength(1);
  });

  it.each(["", "   ", "a".repeat(2001)])("V-06f rejects the adjustment %#", async (adjustment) => {
    const world = await pendingCriteriaWorld();
    await expect(world.decide({ decision: "adjust", adjustment })).rejects.toMatchObject({ reason: "criteria_adjustment_required" });
    expect(await world.stored()).toMatchObject({ status: "pending" });
  });

  it.each(["a", "b".repeat(2000)])("V-06f accepts an adjustment at the limit %#", async (adjustment) => {
    const world = await pendingCriteriaWorld();
    expect((await world.decide({ decision: "adjust", adjustment })).record.adjustment).toBe(adjustment);
  });

  it.each(["ended", "launch_failed"] as const)("V-06h refuses a pending proposal after the session is %s", async (status) => {
    const world = await pendingCriteriaWorld();
    await world.setup.database.update(taskTerminalSessions).set({ status }).where(eq(taskTerminalSessions.id, world.session.id));
    await expect(world.decide()).rejects.toMatchObject({ reason: "session_not_active" });
    expect(await world.userMessages()).toEqual([]);
    expect(criteriaState((await world.stored()).status, status)).toBe("expired");
  });
});
