import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { taskReviewCycles, tasks } from "../src/infra/database/schema";
import { DrizzleReviewCycleDao } from "../src/infra/database/dao/review/drizzleReviewCycleDao";
import { qaCycleWorld } from "./qa-cycle-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

describe("tasks.qa bugs read access", () => {
  it("V-08a rejects a reader without repository access", async () => {
    const world = await qaCycleWorld();
    const cycle = await createCycle(world, world.setup.taskId);
    const input = { projectId: world.setup.project.id, taskId: world.setup.taskId, cycleId: cycle.id };
    await expect(world.callerFor(crypto.randomUUID()).qa.bugs(input)).rejects.toMatchObject({ cause: { reason: "access_revoked" } });
  });

  it("V-08b returns task_unavailable when the cycle belongs to another work", async () => {
    const world = await qaCycleWorld();
    const otherTaskId = crypto.randomUUID();
    await world.setup.database.insert(tasks).values({ id: otherTaskId, projectId: world.setup.project.id, authorUserId: world.setup.ownerId, repositoryId: "202", repositoryNodeId: "R_202", status: "published", title: "Outro trabalho" });
    const cycle = await createCycle(world, otherTaskId);
    const input = { projectId: world.setup.project.id, taskId: world.setup.taskId, cycleId: cycle.id };
    await expect(world.callerFor(world.setup.ownerId).qa.bugs(input)).rejects.toMatchObject({ cause: { reason: "task_unavailable" } });
  });
});

async function createCycle(world: Awaited<ReturnType<typeof qaCycleWorld>>, taskId: string) {
  const cycle = await new DrizzleReviewCycleDao(world.setup.database).create({ taskId, projectId: world.setup.project.id, hostId: world.hostId, startedBy: world.setup.ownerId, requestKey: crypto.randomUUID(), reviewer: { agent: "claude", model: "opus", effort: "max" }, executor: { agent: "claude", model: "sonnet", effort: "high" }, tasksFolder: "docs/specs/qa", partial: false, basis: "tasks", criteriaId: null, kind: "qa" });
  await world.setup.database.update(taskReviewCycles).set({ state: "approved", stepRole: "qa" }).where(eq(taskReviewCycles.id, cycle.id));
  return cycle;
}
