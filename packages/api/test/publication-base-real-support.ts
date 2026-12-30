import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { and, eq } from "drizzle-orm";
import { vi } from "vitest";
import { worktreeTargetOf } from "../src/application/services/worktrees/worktreeRules";
import { RepositoryAuthorizationService } from "../src/application/github/repositoryAuthorizationService";
import { GitHubPullRequestGateway } from "../src/infra/github/githubPullRequestGateway";
import { DrizzleBaseIntegrationDao } from "../src/infra/database/dao/worktrees/drizzleBaseIntegrationDao";
import { createPublicationService } from "../src/infra/publicationComposition";
import { createWorkCodeService } from "../src/infra/workCodeComposition";
import { ExecGitCheckoutInspector } from "../src/infra/terminal/execGitCheckoutInspector";
import { machineIdentity } from "../src/infra/terminal/machineIdentity";
import { GitWorktreeManager } from "../src/infra/worktrees/gitWorktreeManager";
import { taskBaseIntegrations, taskPublications, taskReviewCycles, taskTerminalSessions } from "../src/infra/database/schema";
import { publishBase } from "./regression-integration-support";
import { HARNESS_NOW } from "./terminal-harness";
import { git, worktreeWorld, type WorktreeWorld } from "./worktree-support";
import type { WorktreeMode } from "../src/application/worktrees/worktreeChoice";

const ISSUE_NUMBER = 41;
const AGENTS = { reviewerAgent: "claude", reviewerModel: "sonnet", reviewerEffort: "high", executorAgent: "claude", executorModel: "opus", executorEffort: "max", tasksFolder: "docs/specs/login", partial: false };

async function workFolder(world: WorktreeWorld, mode: WorktreeMode) {
  if (mode !== "worktree") return world.clone;
  const ensured = await new GitWorktreeManager(new ExecGitCheckoutInspector()).ensure(worktreeTargetOf(world.clone, ISSUE_NUMBER));
  if (ensured.kind !== "ready") throw new Error("A worktree do teste não foi criada.");
  return world.worktree;
}

async function seedApprovals(world: WorktreeWorld, scope: { taskId: string; projectId: string }) {
  const { database, ownerId } = world.setup;
  const owner = { ...scope, hostId: machineIdentity(), startedBy: ownerId, ...AGENTS };
  await database.insert(taskReviewCycles).values({ ...owner, requestKey: crypto.randomUUID(), state: "accepted" });
  const approveRegression = async (state: "approved" | "accepted" = "approved") => {
    await database.delete(taskReviewCycles).where(and(eq(taskReviewCycles.taskId, scope.taskId), eq(taskReviewCycles.kind, "regression")));
    const codeTree = await createWorkCodeService(database).current(scope);
    await database.insert(taskReviewCycles).values({ ...owner, requestKey: crypto.randomUUID(), kind: "regression", stepRole: "regression", state, codeTree });
  };
  await approveRegression();
  return approveRegression;
}

function doubleGitHub() {
  vi.spyOn(RepositoryAuthorizationService.prototype, "accessToken").mockResolvedValue("user-token");
  return vi.spyOn(GitHubPullRequestGateway.prototype, "listOpen").mockResolvedValue([]);
}

export async function publicationBaseWorld(options: { mode?: WorktreeMode; work?: Record<string, string> } = {}) {
  const mode = options.mode ?? "worktree";
  const world = await worktreeWorld(mode);
  const folder = await workFolder(world, mode);
  const { database, taskId, ownerId, project } = world.setup;
  const scope = { taskId, projectId: project.id };
  const hostId = machineIdentity();
  const put = async (path: string, content: string) => {
    await mkdir(dirname(join(folder, path)), { recursive: true });
    await writeFile(join(folder, path), content);
  };
  for (const [path, content] of Object.entries(options.work ?? {})) await put(path, content);
  const baseBranch = publishBase(world);
  const approveRegression = await seedApprovals(world, scope);
  const listOpen = doubleGitHub();
  const service = createPublicationService(database, { env: world.harness.env, context: world.harness.context, tools: { has: async () => true }, hostId, now: () => HARNESS_NOW });
  const start = (base = baseBranch) => service.start({ ...scope, actorId: ownerId, requestKey: crypto.randomUUID(), baseBranch: base, choice: { agent: "claude", model: "opus", effort: "max" } });
  const publications = () => database.select().from(taskPublications).where(eq(taskPublications.taskId, taskId));
  const sessions = () => database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.taskId, taskId));
  const latest = (moment: "publication" | "opened" | "regression") => new DrizzleBaseIntegrationDao(database).latest({ taskId, moment });
  const cycles = () => database.select().from(taskReviewCycles).where(eq(taskReviewCycles.taskId, taskId));
  const integrations = async () => (await database.select().from(taskBaseIntegrations).where(eq(taskBaseIntegrations.taskId, taskId)));
  const file = (path: string) => readFile(join(folder, path), "utf8");
  const snapshot = () => ({ head: git(folder, ["rev-parse", "HEAD"]), status: git(folder, ["status", "--porcelain", "--untracked-files=all"]) });
  return { ...world, folder, scope, baseBranch, put, approveRegression, listOpen, service, start, publications, sessions, cycles, integrations, latest, file, snapshot };
}

export type PublicationBaseWorld = Awaited<ReturnType<typeof publicationBaseWorld>>;
