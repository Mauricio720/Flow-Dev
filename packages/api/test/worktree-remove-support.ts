import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { eq } from "drizzle-orm";
import { taskPlanningDecisions, taskPublications, taskReviewCycles, taskTerminalSessions, taskWorktreeChoices, users } from "../src/infra/database/schema";
import { ISSUE_BRANCH, git, worktreeWorld, type WorktreeWorld } from "./worktree-support";

const PR_URL = "https://github.com/acme/shop/pull/57";
const FINISHED_AT = new Date("2026-11-23T14:00:00Z");

export async function publishedWorld(state: "opened" | "blocked" | "publishing" = "opened") {
  const world = await worktreeWorld();
  const bare = join(dirname(world.clone), "origin.git");
  git(dirname(world.clone), ["init", "--bare", "-q", bare]);
  git(world.clone, ["remote", "set-url", "origin", bare]);
  git(world.clone, ["worktree", "add", "-q", "-b", ISSUE_BRANCH, world.worktree, "HEAD"]);
  git(world.worktree, ["push", "-q", "-u", "origin", ISSUE_BRANCH]);
  await seedPublication(world, state);
  return world;
}

export async function seedPublication(world: WorktreeWorld, state: "opened" | "blocked" | "publishing") {
  const finished = state === "publishing" ? {} : { finishedAt: FINISHED_AT, revision: 2 };
  const outcome = state === "opened" ? { prUrl: PR_URL } : state === "blocked" ? { reason: "gh indisponível" } : {};
  await world.setup.database.insert(taskPublications).values({ taskId: world.setup.taskId, projectId: world.setup.project.id, hostId: "host-test", startedBy: world.setup.ownerId, requestKey: crypto.randomUUID(), agent: "claude", model: "opus", effort: "max", branch: ISSUE_BRANCH, baseBranch: "main", issueReference: "closes", state, ...finished, ...outcome });
}

export async function seedReviewingCycle(world: WorktreeWorld) {
  await world.setup.database.insert(taskReviewCycles).values({ taskId: world.setup.taskId, projectId: world.setup.project.id, hostId: "host-test", startedBy: world.setup.ownerId, requestKey: crypto.randomUUID(), reviewerAgent: "claude", reviewerModel: "sonnet", reviewerEffort: "high", executorAgent: "claude", executorModel: "opus", executorEffort: "max", tasksFolder: "docs/specs/login", partial: false, state: "reviewing" });
}

export async function seedSession(world: WorktreeWorld, status: string) {
  const [decision] = await world.setup.database.select().from(taskPlanningDecisions);
  const [session] = await world.setup.database.insert(taskTerminalSessions).values({ taskId: world.setup.taskId, projectId: world.setup.project.id, userId: world.setup.ownerId, planningDecisionId: decision!.id, route: "tech_spec", requestKey: crypto.randomUUID(), checkoutPath: world.worktree, dirty: false, status }).returning({ id: taskTerminalSessions.id });
  return session!.id;
}

export async function attachPublicationSession(world: WorktreeWorld, sessionId: string) {
  await world.setup.database.update(taskPublications).set({ sessionId }).where(eq(taskPublications.taskId, world.setup.taskId));
}

export async function lockBranchRef(world: WorktreeWorld) {
  const lock = git(world.clone, ["rev-parse", "--git-path", `refs/heads/${ISSUE_BRANCH}.lock`]);
  const lockPath = lock.startsWith("/") ? lock : join(world.clone, lock);
  await mkdir(dirname(lockPath), { recursive: true });
  await writeFile(lockPath, "locked");
}

export async function choiceRow(world: WorktreeWorld) {
  const [row] = await world.setup.database.select().from(taskWorktreeChoices).where(eq(taskWorktreeChoices.taskId, world.setup.taskId));
  return row!;
}

export async function ownerName(world: WorktreeWorld) {
  const [owner] = await world.setup.database.select().from(users).where(eq(users.id, world.setup.ownerId));
  return owner!.displayName ?? owner!.name;
}

export function removeInput(world: WorktreeWorld) {
  return { projectId: world.setup.project.id, taskId: world.setup.taskId, requestKey: crypto.randomUUID() };
}

export function localBranch(world: WorktreeWorld) {
  return git(world.clone, ["branch", "--list", ISSUE_BRANCH]);
}
