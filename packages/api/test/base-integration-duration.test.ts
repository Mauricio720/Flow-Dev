import { afterEach, describe, expect, it } from "vitest";
import { StructuredBaseIntegrationLog, type BaseIntegrationLogEntry } from "../src/application/services/worktrees/baseIntegrationLog";
import { WorkBaseService } from "../src/application/services/worktrees/workBaseService";
import type { BaseTarget } from "../src/application/worktrees/baseIntegrator";
import { DrizzleBaseIntegrationDao } from "../src/infra/database/dao/worktrees/drizzleBaseIntegrationDao";
import { stageTaskReader } from "../src/infra/publicationStageComposition";
import { createWorkCodeService } from "../src/infra/workCodeComposition";
import { GitBaseBranchSource } from "../src/infra/worktrees/gitBaseBranchSource";
import { GitBaseIntegrator } from "../src/infra/worktrees/gitBaseIntegrator";
import { GitBranchOrigin } from "../src/infra/worktrees/gitBranchOrigin";
import { conflictingWorld, regressionCycle } from "./regression-integration-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";

const STARTED = Date.parse("2026-12-29T12:00:00Z");
const CHECK_MS = 5_000;
afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

async function slowService() {
  const world = await conflictingWorld();
  const { database, taskId, project } = world.setup;
  let now = STARTED;
  class SlowIntegrator extends GitBaseIntegrator {
    override async check(target: BaseTarget) {
      now += CHECK_MS;
      return super.check(target);
    }
  }
  const entries: BaseIntegrationLogEntry[] = [];
  const dao = new DrizzleBaseIntegrationDao(database);
  const log = new StructuredBaseIntegrationLog((entry) => entries.push(entry));
  const service = new WorkBaseService({ tasks: stageTaskReader(database), origins: new GitBranchOrigin(), integrator: new SlowIntegrator(new GitBaseBranchSource()), integrations: dao, code: createWorkCodeService(database), now: () => new Date(now), log });
  return { world, service, dao, entries, scope: { taskId, projectId: project.id } };
}

describe("base integration duration", () => {
  it("covers the conference of a check and records its end", async () => {
    const { service, dao, entries, scope } = await slowService();
    await service.check({ ...scope, moment: "publication" });
    expect(await dao.latest({ taskId: scope.taskId, moment: "publication" })).toMatchObject({ result: "conflict", createdAt: new Date(STARTED), finishedAt: new Date(STARTED + CHECK_MS) });
    expect(entries).toMatchObject([{ event: "base_check", durationMs: CHECK_MS }]);
  });

  it("starts the duration of an integration before the conference", async () => {
    const { world, service, dao, scope } = await slowService();
    const cycle = await regressionCycle(world);
    await service.integrate({ ...scope, cycleId: cycle.id, round: 1 });
    expect(await dao.latest({ taskId: scope.taskId, moment: "regression" })).toMatchObject({ result: "resolving", createdAt: new Date(STARTED), finishedAt: null });
  });
});
