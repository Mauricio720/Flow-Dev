import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { taskReviewCycles } from "../src/infra/database/schema";
import { RegressionCycleController } from "../src/controllers/regressionCycleController";
import { RegressionContentService } from "../src/application/services/review/regressionContentService";
import { DrizzleRegressionContentDao } from "../src/infra/database/dao/review/drizzleRegressionContentDao";
import { DrizzleTaskSetReadDao } from "../src/infra/database/dao/artifacts/drizzleTaskSetReadDao";
import { createTasksRouter } from "../src/routers/tasks";
import { FIXER, RUNNER, regressionApiWorld, type RegressionApiWorld } from "./regression-api-support";
import { seedCycle } from "./qa-cycle-start-support";
import { workAuthorizationFor } from "./terminal-harness";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

function callerFor(world: RegressionApiWorld, userId: string) {
  const setup = world.setup;
  const content = new RegressionContentService(new DrizzleRegressionContentDao(setup.database));
  const controller = new RegressionCycleController({ service: world.regression, content, repositories: setup.repositoryAccess, tasks: new DrizzleTaskSetReadDao(setup.database), authorization: workAuthorizationFor(setup).workAuthorization });
  return createTasksRouter(undefined, undefined, { regression: controller }).createCaller({ principal: { userId, sessionId: setup.sessionId }, requestId: "regression-test" }).regression;
}

const scopeOf = (world: RegressionApiWorld) => ({ projectId: world.setup.project.id, taskId: world.setup.taskId });
const startOf = (world: RegressionApiWorld) => ({ ...scopeOf(world), requestKey: crypto.randomUUID(), runner: RUNNER, executor: FIXER, confirmOpenSessions: false });

describe("tasks.regression", () => {
  it("V-05j lets the operator start and act through the router", async () => {
    const world = await regressionApiWorld();
    await seedCycle({ world });
    const api = callerFor(world, world.setup.ownerId);
    const started = await api.start(startOf(world));
    const state = await api.get(scopeOf(world));
    expect(state).toMatchObject({ gate: { open: false, reason: "regression_active" }, cycle: { id: started.cycleId, state: "reviewing", round: 1 } });
    expect(await api.request({ ...scopeOf(world), cycleId: started.cycleId, revision: state.cycle!.revision, action: "stop" })).toEqual({ ok: true });
  });

  it.each(["stop", "retry", "fix", "accept"] as const)("V-05j forbids a repository reader from requesting %s", async (action) => {
    const world = await regressionApiWorld();
    const cycle = await seedCycle({ world, kind: "regression", state: "failed" });
    await world.setup.authorize(world.setup.readerId);
    const [before] = await world.setup.database.select().from(taskReviewCycles).where(eq(taskReviewCycles.id, cycle.id));
    await expect(callerFor(world, world.setup.readerId).request({ ...scopeOf(world), cycleId: cycle.id, revision: before!.revision, action })).rejects.toMatchObject({ code: "FORBIDDEN" });
    expect((await world.setup.database.select().from(taskReviewCycles).where(eq(taskReviewCycles.id, cycle.id)))[0]).toEqual(before);
  });

  it("V-05j lets a repository reader read but not start", async () => {
    const world = await regressionApiWorld();
    await seedCycle({ world });
    const cycle = await seedCycle({ world, kind: "regression", state: "approved", startedAt: new Date("2026-11-02T00:00:00Z") });
    await world.setup.authorize(world.setup.readerId);
    const api = callerFor(world, world.setup.readerId);
    expect((await api.get(scopeOf(world))).cycle).toMatchObject({ id: cycle.id, state: "approved" });
    expect(await api.content({ ...scopeOf(world), cycleId: cycle.id, round: 1 })).toEqual({ report: null, counts: null });
    await expect(api.start(startOf(world))).rejects.toMatchObject({ code: "FORBIDDEN" });
    expect(await world.cyclesOfKind("regression")).toHaveLength(1);
  });

  it("V-05j denies reading to someone without repository access", async () => {
    const world = await regressionApiWorld();
    const cycle = await seedCycle({ world, kind: "regression", state: "approved" });
    const api = callerFor(world, world.setup.readerId);
    const refused = { code: "PRECONDITION_FAILED", cause: { reason: "repository_authorization_needed" } };
    await expect(api.get(scopeOf(world))).rejects.toMatchObject(refused);
    await expect(api.content({ ...scopeOf(world), cycleId: cycle.id, round: 1 })).rejects.toMatchObject(refused);
  });
});
