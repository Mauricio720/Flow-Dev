import { afterEach, describe, expect, it } from "vitest";
import { RegressionCycleController } from "../src/controllers/regressionCycleController";
import { RegressionContentService } from "../src/application/services/review/regressionContentService";
import { DrizzleRegressionContentDao } from "../src/infra/database/dao/review/drizzleRegressionContentDao";
import { DrizzleTaskSetReadDao } from "../src/infra/database/dao/artifacts/drizzleTaskSetReadDao";
import { createRegressionService } from "../src/infra/regressionComposition";
import { createTasksRouter } from "../src/routers/tasks";
import { integrationWorld, type IntegrationWorld } from "./regression-integration-world-support";
import { closeTaskFixture } from "./task-api-support";
import { workAuthorizationFor } from "./terminal-harness";
import { cleanupTerminalFolders } from "./terminal-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

function readerCaller(world: IntegrationWorld) {
  const { setup } = world;
  const service = createRegressionService(setup.database, { env: world.harness.env, now: world.clock.now });
  const content = new RegressionContentService(new DrizzleRegressionContentDao(setup.database));
  const controller = new RegressionCycleController({ service, content, repositories: setup.repositoryAccess, tasks: new DrizzleTaskSetReadDao(setup.database), authorization: workAuthorizationFor(setup).workAuthorization });
  return createTasksRouter(undefined, undefined, { regression: controller }).createCaller({ principal: { userId: setup.readerId, sessionId: setup.sessionId }, requestId: "regression-test" }).regression;
}

describe("leitor do repositório durante a resolução", () => {
  it("V-05y lê a integração, mas não pede nova tentativa nem parada", async () => {
    const world = await integrationWorld();
    await world.until(async () => (await world.sessions()).length === 1);
    await world.setup.authorize(world.setup.readerId);
    const scope = { projectId: world.setup.project.id, taskId: world.setup.taskId };
    const reader = readerCaller(world);
    const { cycle } = await reader.get(scope);
    expect(cycle).toMatchObject({ stepRole: "integrate", integration: { result: "resolving", files: [{ path: "src/a.ts" }] } });
    const before = await world.current();
    for (const action of ["retry", "stop"] as const) {
      await expect(reader.request({ ...scope, cycleId: cycle!.id, revision: before.revision, action })).rejects.toMatchObject({ code: "FORBIDDEN" });
    }
    expect(await world.current()).toEqual(before);
    expect(await world.records()).toMatchObject([{ result: "resolving" }]);
    expect(await world.file("src/a.ts")).toContain("<<<<<<< ");
  });
});
