import { afterEach, describe, expect, it } from "vitest";
import { createSessionControllers } from "../src/infra/sessionInteractionComposition";
import { createSessionRouter } from "../src/routers/session";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { pendingCriteriaWorld } from "./criteria-decide-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

type Caught = { code: string; message: string; cause?: { reason: string } };
const OPERATOR_REQUIRED = Object.assign(new Error("operator_required"), { reason: "operator_required" });

async function contractWorld(sessionOverrides: Record<string, unknown> = {}) {
  const world = await pendingCriteriaWorld({ runtime: "flow_dev", ...sessionOverrides });
  const operators = new Set([world.setup.ownerId]);
  const controllers = createSessionControllers(world.setup.database, { workAuthorization: { requireOperate: async ({ projectId, taskId, actorId }) => { if (!operators.has(actorId)) throw OPERATOR_REQUIRED; return { projectId, taskId, actorId, sourceSnapshotId: "snapshot", claimRevision: 1 }; } }, now: () => new Date("2026-11-27T14:10:00Z") });
  const router = createSessionRouter(() => controllers);
  const caller = (userId: string) => router.createCaller({ principal: { userId }, requestId: "criteria-test" });
  const input = { projectId: world.setup.project.id, taskId: world.setup.taskId, sessionId: world.session.id, criteriaId: world.criteriaId, artifactVersion: 1, decision: "approve" as const, requestKey: crypto.randomUUID() };
  const attempt = (userId: string, overrides: Record<string, unknown> = {}) => caller(userId).decideCriteria({ ...input, ...overrides }).then(() => null, (caught: Caught) => caught);
  return { ...world, operators, caller, input, attempt };
}

describe("tasks.session.decideCriteria contract", () => {
  it("V-06d denies a reader, the owner of another session and an owner without operation, writing nothing", async () => {
    const world = await contractWorld();
    world.operators.add(world.setup.readerId);
    expect(await world.attempt(world.setup.readerId)).toMatchObject({ code: "FORBIDDEN", cause: { reason: "session_control_denied" } });
    world.operators.delete(world.setup.ownerId);
    expect(await world.attempt(world.setup.ownerId)).toMatchObject({ code: "FORBIDDEN", cause: { reason: "session_control_denied" } });
    expect(await world.stored()).toMatchObject({ status: "pending", decidedByUserId: null });
    expect(await world.userMessages()).toEqual([]);
  });

  it("V-06d denies an operator who did not open the session", async () => {
    const world = await contractWorld();
    const other = await world.newSession({ runtime: "flow_dev", userId: world.setup.readerId });
    world.operators.add(world.setup.readerId);
    expect(await world.attempt(world.setup.ownerId, { sessionId: other.id })).toMatchObject({ code: "FORBIDDEN", cause: { reason: "session_control_denied" } });
    expect(await world.stored()).toMatchObject({ status: "pending" });
  });

  it("maps the decision errors to the texts of the spec", async () => {
    const world = await contractWorld();
    expect(await world.attempt(world.setup.ownerId, { decision: "adjust" })).toMatchObject({ code: "BAD_REQUEST", message: "Escreva o que ajustar.", cause: { reason: "criteria_adjustment_required" } });
    expect(await world.attempt(world.setup.ownerId, { decision: "adjust", adjustment: "a".repeat(2001) })).toMatchObject({ code: "BAD_REQUEST" });
    const decided = await world.caller(world.setup.ownerId).decideCriteria(world.input);
    expect(decided.criteria).toMatchObject({ id: world.criteriaId, state: "approved", decidedBy: "Ana", version: 1 });
    expect(await world.attempt(world.setup.ownerId, { decision: "adjust", adjustment: "outro", requestKey: crypto.randomUUID() })).toMatchObject({ code: "CONFLICT", message: "Esses critérios já foram decididos." });
    expect(await world.attempt(world.setup.ownerId, { artifactVersion: 2, requestKey: crypto.randomUUID() })).toMatchObject({ code: "CONFLICT" });
  });

  it("refuses a stale version with the spec text", async () => {
    const world = await contractWorld();
    expect(await world.attempt(world.setup.ownerId, { artifactVersion: 2 })).toMatchObject({ code: "CONFLICT", message: "Os critérios mudaram. Confira a versão nova.", cause: { reason: "criteria_changed" } });
  });
});
