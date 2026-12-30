import type { PublicationRecord } from "../src/application/database/dao/publicationDao";
import type { PublicationStageLoaderDeps } from "../src/application/services/publication/publicationStageLoader";
import { PublicationService } from "../src/application/services/publication/publicationService";
import { WorkMachineClaims } from "../src/application/services/machines/workMachineClaims";
import { DrizzleWorkMachineDao } from "../src/infra/database/dao/machines/drizzleWorkMachineDao";
import { DrizzlePublicationDao } from "../src/infra/database/dao/publication/drizzlePublicationDao";
import { DrizzleExecutionReviewDao } from "../src/infra/database/dao/execution-review/drizzleExecutionReviewDao";
import { DrizzleReviewCycleDao } from "../src/infra/database/dao/review/drizzleReviewCycleDao";
import { DrizzleTerminalExecutionDao } from "../src/infra/database/dao/terminal/drizzleTerminalExecutionDao";
import { DrizzleTerminalSessionDao } from "../src/infra/database/dao/terminal/drizzleTerminalSessionDao";
import { DrizzleWorktreeChoiceDao } from "../src/infra/database/dao/worktrees/drizzleWorktreeChoiceDao";
import { GitBranchOrigin } from "../src/infra/worktrees/gitBranchOrigin";
import { GitCheckoutBranchPreparer } from "../src/infra/worktrees/gitCheckoutBranchPreparer";
import { PublicationStageLoader } from "../src/application/services/publication/publicationStageLoader";
import { createTerminalLauncher } from "../src/infra/terminalComposition";
import { createWorktreeRemovalService } from "../src/infra/publicationStageComposition";
import { machineIdentity } from "../src/infra/terminal/machineIdentity";
import { taskReviewCycles } from "../src/infra/database/schema";
import { cleanupTerminalFolders } from "./terminal-support";
import { HARNESS_NOW, terminalHarness } from "./terminal-harness";
import { worktreeWorld } from "./worktree-support";
import { createWorkCodeService } from "../src/infra/workCodeComposition";
import { GitWorktreeManager } from "../src/infra/worktrees/gitWorktreeManager";
import { ExecGitCheckoutInspector } from "../src/infra/terminal/execGitCheckoutInspector";
import { worktreeTargetOf } from "../src/application/services/worktrees/worktreeRules";
const ISSUE_NUMBER = 41;
export const CODE_TREE = "4b825dc642cb6eb9a060e54bf8d69288fbee4904";
const APPROVED_REGRESSION = { state: "approved", codeTree: CODE_TREE };
export function stageFixture(overrides: Partial<{ cycleState: string | null; executionReviewState: string | null; sessionStatus: string; latest: PublicationRecord | null; lastOpened: PublicationRecord | null; regression: { state: string; codeTree: string | null } | null; codeTree: string | null }> = {}) {
  const latest = overrides.latest ?? null;
  const lastOpened = overrides.lastOpened ?? null;
  const deps: PublicationStageLoaderDeps = {
    task: async () => ({ issueNumber: 42, issue: { title: "Add publishing", body: "Issue body" }, repository: { owner: "acme", name: "app" }, checkoutRoot: "/repo", checkoutPath: "/repo/worktree", mode: "worktree" }),
    publications: { latestForTask: async () => latest, lastOpenedForTask: async () => lastOpened },
    reviews: { findLatest: async () => overrides.cycleState === null ? null : ({ state: overrides.cycleState ?? "accepted", partial: false } as never), findLatestByKind: async () => overrides.regression === null ? null : ({ ...(overrides.regression ?? APPROVED_REGRESSION), taskId: "task-42", projectId: "project-1" } as never) },
    code: { current: async () => overrides.codeTree === undefined ? CODE_TREE : overrides.codeTree },
    executionReviews: { findLatestForTask: async () => overrides.executionReviewState ? ({ state: overrides.executionReviewState } as never) : null },
    sessions: { sessionsOf: async () => [{ status: overrides.sessionStatus ?? "ended" }] as never },
    choices: { state: async () => ({ choice: { mode: "worktree", chosenByUserId: "operator", chosenAt: new Date(), removedAt: null, removedBy: null }, opened: true, removedAt: null, removedBy: null, removedByName: null }) },
    origins: { defaultBase: async () => "development", isValidBranchName: async () => true },
    branches: { inspect: async () => ({ kind: "already_on_branch" }), prepare: async () => ({ kind: "ready", created: false }) },
    removal: { blockReason: async () => null },
  };
  return deps;
}

export function publicationRecord(overrides: Partial<PublicationRecord> = {}): PublicationRecord {
  return { id: crypto.randomUUID(), taskId: "task-42", projectId: "project-1", hostId: "host-1", startedBy: "operator", requestKey: crypto.randomUUID(), sessionId: null, agent: "claude", model: "opus", effort: "max", branch: "flow/issue-42", baseBranch: "development", issueReference: "closes", state: "opened", prUrl: "https://github.com/acme/app/pull/57", reason: null, report: "status: OPENED\nurl: https://github.com/acme/app/pull/57", startedAt: new Date("2026-11-28T10:00:00Z"), finishedAt: new Date("2026-11-28T10:01:00Z"), revision: 2, ...overrides };
}

export function startFixture(options: { mode?: "worktree" | "checkout"; activePath?: boolean; branchPlan?: "create" | "already_on_branch" | "branch_exists"; prepareResult?: "failed" | "origin_unrecorded" | "branch_exists"; launchFailure?: string | Error; baseResult?: "current" | "conflict" | "unavailable"; rejectedName?: string } = {}) {
  const records: PublicationRecord[] = [];
  const events: unknown[] = [], baseChecks: string[] = [];
  const stageDeps = stageFixture();
  stageDeps.task = async () => ({ issueNumber: 42, issue: { title: "Add publishing", body: "Issue body" }, repository: { owner: "acme", name: "app" }, checkoutRoot: "/repo", checkoutPath: "/repo", mode: options.mode ?? "worktree" });
  stageDeps.branches.inspect = async () => ({ kind: options.branchPlan ?? "already_on_branch", ...((options.branchPlan === "create") ? { from: "development" } : {}) }) as never;
  stageDeps.branches.prepare = async () => options.prepareResult ? { kind: options.prepareResult } : { kind: "ready", created: true };
  let publishing = false;
  const publications = {
    findByRequestKey: async ({ startedBy, requestKey }: { startedBy: string; requestKey: string }) => records.find((record) => record.startedBy === startedBy && record.requestKey === requestKey) ?? null,
    latestForTask: async () => records.at(-1) ?? null,
    lastOpenedForTask: async () => records.find((record) => record.state === "opened") ?? null,
    insertPublishing: async (input: Omit<PublicationRecord, "id" | "sessionId" | "prUrl" | "reason" | "report" | "startedAt" | "finishedAt" | "revision" | "state">) => {
      if (publishing) return "conflict" as const;
      publishing = true;
      const record = publicationRecord({ ...input, state: "publishing", sessionId: null, prUrl: null, reason: null, report: null, finishedAt: null });
      records.push(record);
      return record;
    },
    attachSession: async ({ id, sessionId }: { id: string; sessionId: string }) => { const record = records.find((item) => item.id === id)!; record.sessionId = sessionId; return true; },
    finish: async ({ id, state, reason, at }: { id: string; state: "opened" | "blocked"; reason: string | null; at: Date }) => { const record = records.find((item) => item.id === id)!; record.state = state; record.reason = reason; record.finishedAt = at; publishing = false; return true; },
  };
  const service = new PublicationService({ stageLoader: new PublicationStageLoader(stageDeps), publications: publications as never, origins: { defaultBase: async () => "development", isValidBranchName: async ({ name }) => name !== options.rejectedName }, branches: stageDeps.branches, launcher: { launch: async () => { if (options.launchFailure) throw typeof options.launchFailure === "string" ? new Error(options.launchFailure) : options.launchFailure; return { session: { id: "session-1" }, created: true } as never; } }, hasActiveSessionAtPath: async () => options.activePath ?? false, logStarted: (event) => events.push(event), logFinished: (event) => events.push(event), hostId: "host-1", machineClaims: new WorkMachineClaims({ claim: async () => ({ claimed: false }), releaseUnused: async () => false }), now: () => new Date("2026-11-28T11:00:00Z"), baseCheck: { check: async ({ baseBranch }) => (baseChecks.push(baseBranch), options.baseResult) ? ({ id: "base-1", taskId: "task-42", cycleId: null, round: null, publicationId: null, moment: "publication", baseBranch: "development", baseSha: null, result: options.baseResult, files: [{ path: "src/a.ts", decision: null, reason: null }], extraFiles: [], pullRequests: null, backupRef: null, mergedTree: null, failure: options.baseResult === "unavailable" ? "git_failed" : null, createdAt: new Date(), finishedAt: new Date() }) : null } });
  return { service, records, events, publications, baseChecks };
}

export async function realPublicationFixture() {
  const work = await worktreeWorld();
  const harness = await terminalHarness(work.setup);
  const hostId = machineIdentity();
  const planning = await new DrizzleTerminalSessionDao(work.setup.database).approvedPlanning(work.setup.taskId);
  const project = work.setup.project;
  await work.setup.database.insert(taskReviewCycles).values({ taskId: work.setup.taskId, projectId: project.id, hostId, startedBy: work.setup.ownerId, requestKey: crypto.randomUUID(), reviewerAgent: "claude", reviewerModel: "sonnet", reviewerEffort: "high", executorAgent: "claude", executorModel: "opus", executorEffort: "max", tasksFolder: "docs/specs/login", partial: false, state: "accepted" });
  await seedCurrentRegression(work, hostId);
  const publications = new DrizzlePublicationDao(work.setup.database);
  const origins = new GitBranchOrigin();
  const branches = new GitCheckoutBranchPreparer();
  const sessions = new DrizzleTerminalSessionDao(work.setup.database);
  const loader = new PublicationStageLoader({ task: async () => ({ issueNumber: planning!.issue.number, issue: { title: planning!.issue.title, body: planning!.issue.body }, repository: { owner: project.repository!.owner, name: project.repository!.name }, checkoutRoot: work.clone, checkoutPath: work.clone, mode: "worktree" }), publications, reviews: new DrizzleReviewCycleDao(work.setup.database), code: createWorkCodeService(work.setup.database), executionReviews: new DrizzleExecutionReviewDao(work.setup.database), sessions: new DrizzleTerminalExecutionDao(work.setup.database), choices: new DrizzleWorktreeChoiceDao(work.setup.database), origins, branches, removal: createWorktreeRemovalService(work.setup.database) });
  const service = new PublicationService({ stageLoader: loader, publications, origins, branches, launcher: createTerminalLauncher(work.setup.database, { env: harness.env, context: harness.context, hostId, now: () => HARNESS_NOW, tools: { has: async () => true } }), hasActiveSessionAtPath: (path) => sessions.hasActiveSessionAtPath({ path, hostId }), logStarted: () => undefined, logFinished: () => undefined, hostId, machineClaims: new WorkMachineClaims(new DrizzleWorkMachineDao(work.setup.database)), now: () => HARNESS_NOW });
  return { service, work, harness, hostId };
}

async function seedCurrentRegression(work: Awaited<ReturnType<typeof worktreeWorld>>, hostId: string) {
  const ensured = await new GitWorktreeManager(new ExecGitCheckoutInspector()).ensure(worktreeTargetOf(work.clone, ISSUE_NUMBER));
  if (ensured.kind !== "ready") throw new Error("Publication fixture worktree unavailable");
  const scope = { taskId: work.setup.taskId, projectId: work.setup.project.id };
  const codeTree = await createWorkCodeService(work.setup.database).current(scope);
  await work.setup.database.insert(taskReviewCycles).values({ ...scope, hostId, startedBy: work.setup.ownerId, requestKey: crypto.randomUUID(), reviewerAgent: "claude", reviewerModel: "sonnet", reviewerEffort: "high", executorAgent: "claude", executorModel: "opus", executorEffort: "max", tasksFolder: "docs/specs/login", partial: false, kind: "regression", stepRole: "regression", state: "approved", codeTree });
}
