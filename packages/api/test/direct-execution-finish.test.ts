import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { taskAcceptanceCriteria, taskArtifacts, taskExecutionReviews, taskTerminalEvents, taskTerminalMessages, taskTerminalSessions } from "../src/infra/database/schema";
import { DrizzleDirectExecutionFinishDao } from "../src/infra/database/dao/terminal/drizzleDirectExecutionFinishDao";
import { DrizzleSessionControlDao } from "../src/infra/database/dao/terminal/drizzleSessionControlDao";
import { DirectExecutionFinishStep } from "../src/application/services/terminal/directExecutionFinishStep";
import { HOST_ID, OTHER_HOST_ID, flowDevWorld, insertFlowDevSession, insertPendingRequest } from "./session-interaction-support";
import { closeTaskFixture } from "./task-api-support";

afterEach(closeTaskFixture);

const APPROVED_AT = new Date("2026-11-28T22:31:00Z");
const BEFORE_APPROVAL = new Date("2026-11-28T22:30:00Z");
const AFTER_APPROVAL = new Date("2026-11-28T22:45:00Z");
const NOW = new Date("2026-11-28T22:46:00Z");

async function directWorld(overrides: Record<string, unknown> = {}) {
  const { setup, decisionId, session } = await flowDevWorld({ status: "waiting", route: "prd", ...overrides });
  const [artifact] = await setup.database.insert(taskArtifacts).values({ taskId: setup.taskId, projectId: setup.project.id, relativePath: "docs/specs/aviso/criterios.md" }).returning();
  const approve = () => setup.database.insert(taskAcceptanceCriteria).values({ taskId: setup.taskId, planningDecisionId: decisionId, sessionId: session.id, path: "docs/specs/aviso/criterios.md", artifactId: artifact!.id, artifactVersion: 1, status: "approved", decidedByUserId: setup.ownerId, decidedAt: APPROVED_AT, decisionRequestKey: crypto.randomUUID() } as never);
  const endTurn = (sessionId: string, occurredAt: Date) => setup.database.insert(taskTerminalEvents).values({ sessionId, kind: "waiting", summary: "Turn ended", occurredAt });
  const finished = () => new DrizzleDirectExecutionFinishDao(setup.database).finishedSessionIds(HOST_ID);
  return { setup, decisionId, session, approve, endTurn, finished };
}

describe("direct execution finish", () => {
  it("finds the route session whose turn ended after the criteria were approved", async () => {
    const world = await directWorld();
    await world.approve();
    await world.endTurn(world.session.id, AFTER_APPROVAL);
    expect(await world.finished()).toEqual([world.session.id]);
  });

  it("keeps the session open while the last turn ended before the approval or nothing was approved", async () => {
    const world = await directWorld();
    await world.endTurn(world.session.id, AFTER_APPROVAL);
    expect(await world.finished()).toEqual([]);
    const approvedLater = await directWorld();
    await approvedLater.endTurn(approvedLater.session.id, BEFORE_APPROVAL);
    await approvedLater.approve();
    expect(await approvedLater.finished()).toEqual([]);
  });

  it("keeps the session open with a pending question, a queued message, another status or another host", async () => {
    const world = await directWorld();
    await world.approve();
    await world.endTurn(world.session.id, AFTER_APPROVAL);
    await insertPendingRequest({ setup: world.setup, sessionId: world.session.id }, "question");
    const queued = await insertFlowDevSession(world.setup, world.decisionId, { status: "waiting" });
    await world.endTurn(queued.id, AFTER_APPROVAL);
    await world.setup.database.insert(taskTerminalMessages).values({ sessionId: queued.id, role: "user", content: "mais uma coisa" });
    const running = await insertFlowDevSession(world.setup, world.decisionId, { status: "running" });
    await world.endTurn(running.id, AFTER_APPROVAL);
    const elsewhere = await insertFlowDevSession(world.setup, world.decisionId, { status: "waiting", hostId: OTHER_HOST_ID });
    await world.endTurn(elsewhere.id, AFTER_APPROVAL);
    expect(await world.finished()).toEqual([]);
  });

  it("V-10a leaves a session with an execution review to the review step and still ends an old one", async () => {
    const world = await directWorld();
    await world.approve();
    await world.endTurn(world.session.id, AFTER_APPROVAL);
    expect(await world.finished()).toEqual([world.session.id]);
    await world.setup.database.insert(taskExecutionReviews).values({ taskId: world.setup.taskId, executionSessionId: world.session.id, reviewerMode: "same" });
    expect(await world.finished()).toEqual([]);
    const old = await insertFlowDevSession(world.setup, world.decisionId, { status: "waiting", route: "prd" });
    await world.endTurn(old.id, AFTER_APPROVAL);
    expect(await world.finished()).toEqual([old.id]);
  });

  it("requests the end of the finished session once", async () => {
    const world = await directWorld();
    await world.approve();
    await world.endTurn(world.session.id, AFTER_APPROVAL);
    const logs: string[] = [];
    const step = new DirectExecutionFinishStep({ finished: new DrizzleDirectExecutionFinishDao(world.setup.database), controls: new DrizzleSessionControlDao(world.setup.database), hostId: HOST_ID, now: () => NOW, log: { info: (event) => logs.push(event) } });
    await step.run();
    await step.run();
    const [row] = await world.setup.database.select({ endRequestedAt: taskTerminalSessions.endRequestedAt }).from(taskTerminalSessions).where(eq(taskTerminalSessions.id, world.session.id));
    expect(row?.endRequestedAt).toEqual(NOW);
    expect(logs).toEqual(["direct_execution.finished"]);
  });
});
