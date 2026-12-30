import { afterEach, describe, expect, it } from "vitest";
import type { WorktreeMode } from "../src/application/worktrees/worktreeChoice";
import { DrizzleBaseIntegrationDao } from "../src/infra/database/dao/worktrees/drizzleBaseIntegrationDao";
import { DrizzleReviewCycleDao } from "../src/infra/database/dao/review/drizzleReviewCycleDao";
import { taskReviewRounds } from "../src/infra/database/schema";
import { machineIdentity } from "../src/infra/terminal/machineIdentity";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { worktreeWorld } from "./worktree-support";

const CHECKED_SHA = "a".repeat(40);
const OTHER = { number: 90, title: "Outro trabalho", files: ["src/a.ts"] };

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

type Recorded = { baseSha?: string | null; pullRequests?: typeof OTHER[] | null; result?: "integrated" | "unavailable" };

async function viewedPullRequests(mode: WorktreeMode | null, { baseSha = CHECKED_SHA, pullRequests = null, result = "integrated" }: Recorded = {}) {
  const { setup } = await worktreeWorld(mode);
  const cycles = new DrizzleReviewCycleDao(setup.database);
  const cycle = await cycles.create({ taskId: setup.taskId, projectId: setup.project.id, hostId: machineIdentity(), startedBy: setup.ownerId, requestKey: crypto.randomUUID(), reviewer: { agent: "claude", model: "opus", effort: "max" }, executor: { agent: "claude", model: "sonnet", effort: "high" }, tasksFolder: "docs/specs/test", partial: false, basis: "tasks", criteriaId: null, kind: "regression", stepRole: "regression" });
  await setup.database.insert(taskReviewRounds).values({ cycleId: cycle.id, number: 1 });
  const integrations = new DrizzleBaseIntegrationDao(setup.database);
  const record = await integrations.insert({ taskId: cycle.taskId, cycleId: cycle.id, round: 1, publicationId: null, moment: "regression", baseBranch: "main", baseSha, result: "resolving", files: [], extraFiles: [], pullRequests, backupRef: null, mergedTree: null, failure: null });
  if (record === "already_resolving") throw new Error("Unexpected existing integration");
  await integrations.finish({ id: record.id, result });
  const view = await cycles.viewRegression(cycle.id);
  return { current: view!.integration!.pullRequests, round: view!.rounds[0]!.integration!.pullRequests };
}

describe("outros PRs na integração da rodada", () => {
  it("comparação que falhou em trabalho com worktree chega como não conferida", async () => {
    expect(await viewedPullRequests("worktree")).toEqual({ current: null, round: null });
  });

  it("falha depois de a base ser conferida continua como não conferida", async () => {
    expect(await viewedPullRequests("worktree", { result: "unavailable" })).toEqual({ current: null, round: null });
  });

  it("trabalho sem worktree não compara, então não há o que avisar", async () => {
    expect(await viewedPullRequests("checkout")).toEqual({ current: [], round: [] });
    expect(await viewedPullRequests(null)).toEqual({ current: [], round: [] });
  });

  it("base que não foi conferida não compara os outros PRs", async () => {
    expect(await viewedPullRequests("worktree", { baseSha: null, result: "unavailable" })).toEqual({ current: [], round: [] });
  });

  it("os PRs gravados chegam como estão", async () => {
    expect(await viewedPullRequests("worktree", { pullRequests: [OTHER] })).toEqual({ current: [OTHER], round: [OTHER] });
  });
});
