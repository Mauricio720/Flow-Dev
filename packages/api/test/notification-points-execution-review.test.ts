import { afterEach, describe, expect, it } from "vitest";
import { taskAcceptanceCriteria, taskArtifacts, taskPlanningDecisions } from "../src/infra/database/schema";
import { DrizzleExecutionReviewDao } from "../src/infra/database/dao/execution-review/drizzleExecutionReviewDao";
import { REPORT_PATH } from "./execution-review-support";
import { APPROVED_REPORT, BLOCKED_REPORT, BLOCK, stepWorld } from "./execution-review-step-support";
import { recordedDeliveries } from "./support/notificationPoints";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { editOf, openedSession } from "./terminal-event-support";
import { writeFileIn } from "./artifact-capture-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

const CRITERIA = "docs/specs/login/criterios.md";

async function answeredRound(report: string) {
  const world = await stepWorld({ mode: "same" }, { realNotifications: true });
  await world.setState("reviewing", 2);
  world.files.set(REPORT_PATH, report);
  await world.answer(world.session.id, BLOCK);
  return world;
}

const eventsOf = async (world: Awaited<ReturnType<typeof stepWorld>>) => (await recordedDeliveries(world.setup.database)).map((row) => [row.kind, row.occurrenceKey]);

describe("execution review notification points", () => {
  it("V-11a records EV-23 once when the review approves", async () => {
    const world = await answeredRound(APPROVED_REPORT);
    await world.step.run();
    await world.step.run();
    expect(await eventsOf(world)).toEqual([["EV-23", `EV-23:${world.setup.taskId}:${world.review.id}:2`]]);
  });

  it("V-11b records EV-24 exactly once for a blocked round across two ticks", async () => {
    const world = await answeredRound(BLOCKED_REPORT);
    await world.step.run();
    await world.step.run();
    const rows = await recordedDeliveries(world.setup.database);
    expect(rows.map((row) => [row.kind, row.occurrenceKey])).toEqual([["EV-24", `EV-24:${world.setup.taskId}:${world.review.id}:2`]]);
    expect(rows[0]!.refs).toMatchObject({ reviewId: world.review.id, round: 2 });
  });
});

async function endEdit(world: Awaited<ReturnType<typeof openedSession>>) {
  await writeFileIn(world.clone, "src/app.ts", "export {}");
  await world.send(editOf(world.clone, "src/app.ts"));
  await world.controller.capture(world.sessionId, "stop");
}

async function approveCriteria(world: Awaited<ReturnType<typeof openedSession>>) {
  const database = world.setup.database;
  const [artifact] = await database.insert(taskArtifacts).values({ taskId: world.setup.taskId, projectId: world.setup.project.id, relativePath: CRITERIA }).returning();
  const [decision] = await database.select().from(taskPlanningDecisions);
  await database.insert(taskAcceptanceCriteria).values({ taskId: world.setup.taskId, planningDecisionId: decision!.id, sessionId: world.sessionId, path: CRITERIA, artifactId: artifact!.id, artifactVersion: 1, status: "approved", decidedByUserId: world.setup.ownerId, decidedAt: new Date(Date.now() - 60_000), decisionRequestKey: crypto.randomUUID() });
}

describe("execution review and the end-of-implementation notice", () => {
  it("V-11c still records EV-09 for a session of the old flow", async () => {
    const world = await openedSession();
    await approveCriteria(world);
    await endEdit(world);
    expect((await recordedDeliveries(world.setup.database)).map((row) => row.kind)).toEqual(["EV-09"]);
  });

  it("V-11c records no EV-09 for a session of the new flow", async () => {
    const world = await openedSession();
    const database = world.setup.database;
    await database.transaction((tx) => new DrizzleExecutionReviewDao(database).create(tx as never, { taskId: world.setup.taskId, executionSessionId: world.sessionId, reviewer: { mode: "same" } }));
    await approveCriteria(world);
    await endEdit(world);
    expect((await recordedDeliveries(database)).filter((row) => row.kind === "EV-09")).toEqual([]);
  });
});
