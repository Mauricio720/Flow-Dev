import { afterEach, describe, expect, it, vi } from "vitest";
import { projectLocalCheckouts } from "../src/infra/database/schema";
import { eq } from "drizzle-orm";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { cycle } from "./session-worker-support";
import { reviewCycleWorkerWorld } from "./review-cycle-world";
import { request as requestStop, tickUntil as tickReviewUntil } from "./review-cycle-sessions-support";
import { CAVEATS_ONCE, requestAction } from "./review-cycle-caveats-support";
import { APPROVED_ONCE } from "./review-cycle-rounds-support";
import { HOLD, completeTask, planRunWorkerWorld, runRow, tickUntil } from "./plan-run-step-support";
import { realRecorder, recordedDeliveries } from "./support/notificationPoints";

afterEach(async () => { vi.restoreAllMocks(); await closeTaskFixture(); await cleanupTerminalFolders(); });

const TWO_SESSIONS = [{ taskIds: ["task_01"] }, { taskIds: ["task_02"] }];
const kindsOf = async (database: Parameters<typeof recordedDeliveries>[0]) => (await recordedDeliveries(database)).map((row) => row.kind);

describe("review, plan and publication notification points", () => {
  it("V-07a records EV-05 with the cycle and round when the review ends with caveats", async () => {
    const world = await reviewCycleWorkerWorld(CAVEATS_ONCE);
    const caveats = await tickReviewUntil(world, (current) => current.state === "caveats");
    const rows = await recordedDeliveries(world.setup.database);
    expect(rows.map((row) => [row.kind, row.occurrenceKey, row.refs])).toEqual([["EV-05", `EV-05:${world.setup.taskId}:${caveats.id}:1`, { cycleId: caveats.id, round: 1 }]]);
    expect(rows[0]!.content.detail).toEqual({ kind: "text", text: "Relatório de ressalvas" });
  });

  it("V-07b records EV-10 when the review is approved", async () => {
    const world = await reviewCycleWorkerWorld(APPROVED_ONCE);
    const approved = await tickReviewUntil(world, (current) => current.state === "approved");
    expect((await recordedDeliveries(world.setup.database)).map((row) => [row.kind, row.refs])).toEqual([["EV-10", { cycleId: approved.id, round: 1 }]]);
  });

  it("V-07c records EV-15 when the review falls into failure", async () => {
    const world = await reviewCycleWorkerWorld([{ kind: "end_turn" }, { kind: "wait_message" }]);
    const failed = await tickReviewUntil(world, (current) => current.state === "failed");
    const rows = await recordedDeliveries(world.setup.database);
    expect(rows.map((row) => [row.kind, row.refs])).toEqual([["EV-15", { cycleId: failed.id, round: 1 }]]);
    expect(rows[0]!.content.detail).toEqual({ kind: "text", text: expect.any(String) });
  });

  it("V-07i records nothing when the operator accepts the approved review", async () => {
    const world = await reviewCycleWorkerWorld(APPROVED_ONCE);
    await tickReviewUntil(world, (current) => current.state === "approved");
    const before = await kindsOf(world.setup.database);
    await requestAction(world as never, "accept");
    await tickReviewUntil(world, (current) => current.state === "accepted");
    expect(before).toEqual(["EV-10"]);
    expect(await kindsOf(world.setup.database)).toEqual(["EV-10"]);
  });

  it("V-07i records nothing when the operator stops the review in progress", async () => {
    const world = await reviewCycleWorkerWorld();
    await cycle(world.worker);
    await requestStop(world, "stop");
    await tickReviewUntil(world, (current) => current.state === "stopped");
    expect(await recordedDeliveries(world.setup.database)).toEqual([]);
  });

  it("V-07d records EV-08 with the plan run when every item is finished", async () => {
    vi.spyOn(console, "info").mockImplementation(() => undefined);
    const world = await planRunWorkerWorld((_context, index) => completeTask(index === 0 ? "01" : "02"), TWO_SESSIONS);
    await world.start();
    await tickUntil(world, async () => (await runRow(world)).state === "completed");
    const run = await runRow(world);
    const [delivery] = await recordedDeliveries(world.setup.database);
    expect(delivery).toMatchObject({ kind: "EV-08", occurrenceKey: `EV-08:${world.setup.taskId}:${run.id}`, refs: { planRunId: run.id } });
    expect(delivery!.content.detail).toBeUndefined();
  });

  it("V-07e records EV-14 when the system pauses the plan run", async () => {
    vi.spyOn(console, "info").mockImplementation(() => undefined);
    const world = await planRunWorkerWorld(() => HOLD, TWO_SESSIONS);
    await world.start();
    await world.setup.database.delete(projectLocalCheckouts).where(eq(projectLocalCheckouts.projectId, world.setup.project.id));
    await cycle(world);
    const run = await runRow(world);
    expect(run.state).toBe("paused");
    expect((await recordedDeliveries(world.setup.database)).map((row) => [row.kind, row.refs])).toEqual([["EV-14", { planRunId: run.id }]]);
  });

  it("V-07f records nothing when the operator pauses the plan run", async () => {
    vi.spyOn(console, "info").mockImplementation(() => undefined);
    const world = await planRunWorkerWorld(() => HOLD, TWO_SESSIONS);
    const started = await world.start();
    await world.service.pause({ ...world.scope, actorId: world.setup.ownerId, revision: started.revision });
    await cycle(world);
    expect((await runRow(world)).state).toBe("paused");
    expect(await recordedDeliveries(world.setup.database)).toEqual([]);
  });
});
