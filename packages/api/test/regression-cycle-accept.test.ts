import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { taskReviewCycles, taskTerminalSessions } from "../src/infra/database/schema";
import { DrizzleReviewCycleDao } from "../src/infra/database/dao/review/drizzleReviewCycleDao";
import { createWorkCodeService } from "../src/infra/workCodeComposition";
import { regressionCycleWorkerWorld } from "./regression-cycle-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { cycle } from "./session-worker-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

describe("regression cycle acceptance", () => {
  it.each(["caveats", "failed", "approved", "accepted"] as const)("V-06j accepts from %s and records the operator and time", async (state) => {
    const world = await regressionCycleWorkerWorld(() => [{ kind: "wait_message" }]);
    await openSession(world);
    const at = world.clock.now();
    await world.setup.database.update(taskReviewCycles).set({ state, stepStartedAt: null, endedAt: state === "approved" || state === "accepted" ? at : null }).where(eq(taskReviewCycles.id, world.regressionCycle.id));
    const current = await currentCycle(world);
    await new DrizzleReviewCycleDao(world.setup.database).requestAction({ cycleId: current.id, revision: current.revision, action: "accept", by: world.setup.ownerId, at });
    await cycle(world);
    const accepted = await currentCycle(world);
    expect(accepted).toMatchObject({ state: "accepted", endedBy: world.setup.ownerId, endedAt: at });
  });

  it("V-06k logs the cycle, operator, previous state and acceptance time", async () => {
    const world = await regressionCycleWorkerWorld(() => [{ kind: "wait_message" }]);
    await openSession(world);
    const initial = await currentCycle(world);
    await world.setup.database.update(taskReviewCycles).set({ state: "caveats", stepStartedAt: null }).where(eq(taskReviewCycles.id, initial.id));
    const current = await currentCycle(world);
    const at = world.clock.now();
    await new DrizzleReviewCycleDao(world.setup.database).requestAction({ cycleId: current.id, revision: current.revision, action: "accept", by: world.setup.ownerId, at });
    await cycle(world);
    const accepted = world.log.entries.find((entry) => entry.event === "[review] cycle_accepted");
    expect(accepted?.fields).toMatchObject({ cycleId: current.id, taskId: current.taskId, kind: "regression", actorId: world.setup.ownerId, previousState: "caveats", acceptedAt: at.toISOString() });
  });

  it("V-07g stores the code tree at acceptance time", async () => {
    const world = await regressionCycleWorkerWorld(() => [{ kind: "wait_message" }]);
    await openSession(world);
    const current = await currentCycle(world);
    const original = current.codeTree;
    const [session] = await world.setup.database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.id, current.reviewSessionId!));
    await mkdir(join(session!.checkoutPath, "src"), { recursive: true });
    await writeFile(join(session!.checkoutPath, "src/regression-accepted.ts"), "export const accepted = true;\n");
    const expected = await createWorkCodeService(world.setup.database).current({ taskId: current.taskId, projectId: current.projectId });
    await world.setup.database.update(taskReviewCycles).set({ state: "approved", stepStartedAt: null }).where(eq(taskReviewCycles.id, current.id));
    const approved = await currentCycle(world);
    await new DrizzleReviewCycleDao(world.setup.database).requestAction({ cycleId: approved.id, revision: approved.revision, action: "accept", by: world.setup.ownerId, at: world.clock.now() });
    await cycle(world);
    expect((await currentCycle(world)).codeTree).toBe(expected);
    expect(expected).not.toBe(original);
  });
});

async function openSession(world: Awaited<ReturnType<typeof regressionCycleWorkerWorld>>) {
  await cycle(world);
  await cycle(world);
}

async function currentCycle(world: Awaited<ReturnType<typeof regressionCycleWorkerWorld>>) {
  return (await world.setup.database.select().from(taskReviewCycles).where(eq(taskReviewCycles.id, world.regressionCycle.id)))[0]!;
}
