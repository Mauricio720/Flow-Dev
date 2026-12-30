import { afterEach, describe, expect, it } from "vitest";
import { DrizzleBaseIntegrationDao } from "../src/infra/database/dao/worktrees/drizzleBaseIntegrationDao";
import { DrizzleReviewCycleDao } from "../src/infra/database/dao/review/drizzleReviewCycleDao";
import { machineIdentity } from "../src/infra/terminal/machineIdentity";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { worktreeWorld } from "./worktree-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

describe("regression integration view", () => {
  it("returns the current integration and its conflict paths", async () => {
    const world = await worktreeWorld();
    const cycle = await new DrizzleReviewCycleDao(world.setup.database).create({
      taskId: world.setup.taskId, projectId: world.setup.project.id, hostId: machineIdentity(), startedBy: world.setup.ownerId,
      requestKey: crypto.randomUUID(), reviewer: { agent: "claude", model: "opus", effort: "max" },
      executor: { agent: "claude", model: "sonnet", effort: "high" }, tasksFolder: "docs/specs/test", partial: false,
      basis: "tasks", criteriaId: null, kind: "regression", stepRole: "integrate",
    });
    const integrations = new DrizzleBaseIntegrationDao(world.setup.database);
    const record = await integrations.insert({ taskId: cycle.taskId, cycleId: cycle.id, round: 1, publicationId: null, moment: "regression", baseBranch: "main", baseSha: "a".repeat(40), result: "resolving", files: [], extraFiles: [], pullRequests: null, backupRef: null, mergedTree: null, failure: null });
    if (record === "already_resolving") throw new Error("Unexpected existing integration");
    await integrations.finish({ id: record.id, result: "conflict", files: [{ path: "src/a.ts", decision: null, reason: null }] });
    const view = await new DrizzleReviewCycleDao(world.setup.database).viewRegression(cycle.id);
    expect(view).toMatchObject({ stepRole: "integrate", integration: { result: "conflict", files: [{ path: "src/a.ts" }] } });
  });
});
