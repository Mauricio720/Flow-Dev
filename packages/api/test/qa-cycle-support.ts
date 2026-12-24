import { DrizzleExecutionReviewDao } from "../src/infra/database/dao/execution-review/drizzleExecutionReviewDao";
import { DrizzleReviewCycleDao } from "../src/infra/database/dao/review/drizzleReviewCycleDao";
import { DrizzleReviewCycleWorkerDao } from "../src/infra/database/dao/review/drizzleReviewCycleWorkerDao";
import { DrizzleTerminalExecutionDao } from "../src/infra/database/dao/terminal/drizzleTerminalExecutionDao";
import { DrizzleWorktreeChoiceDao } from "../src/infra/database/dao/worktrees/drizzleWorktreeChoiceDao";
import { DrizzleProjectDao } from "../src/infra/database/dao/projects/drizzleProjectDao";
import { DrizzleLocalCheckoutDao } from "../src/infra/database/dao/projects/drizzleLocalCheckoutDao";
import { DrizzleAccessDao } from "../src/infra/database/dao/drizzleAccessDao";
import { DrizzleSessionHostDao } from "../src/infra/database/dao/terminal/drizzleSessionHostDao";
import { DrizzleTaskSetReadDao } from "../src/infra/database/dao/artifacts/drizzleTaskSetReadDao";
import { QaCycleService, type QaStartInput } from "../src/application/services/review/qaCycleService";
import { ReviewCycleService, type ReviewStartInput } from "../src/application/services/review/reviewCycleService";
import { TaskSetLoader } from "../src/application/services/tasks-set/taskSetLoader";
import { DrizzleReviewPlanningSource } from "../src/infra/database/dao/review/drizzleReviewPlanningSource";
import { HeartbeatSessionServiceStatus } from "../src/application/services/terminal/sessionServiceStatus";
import { TerminalOpenGuard } from "../src/application/services/terminal/terminalOpenGuard";
import { ConsoleTerminalLog } from "../src/application/services/terminal/terminalLaunchLog";
import { LocalCheckoutService } from "../src/application/services/projects/localCheckoutService";
import { PublishedCodexCatalog } from "../src/application/services/terminal/publishedCodexCatalog";
import { ExecGitCheckoutInspector } from "../src/infra/terminal/execGitCheckoutInspector";
import { REGISTERED_SESSION_AGENTS } from "../src/infra/registeredSessionAgents";
import { machineIdentity } from "../src/infra/terminal/machineIdentity";
import { readySetup } from "./terminal-open-support";
import { HARNESS_NOW, workAuthorizationFor } from "./terminal-harness";
import { QaCycleController } from "../src/controllers/qaCycleController";
import { QaContentService } from "../src/application/services/review/qaContentService";
import { DrizzleQaContentDao } from "../src/infra/database/dao/review/drizzleQaContentDao";
import { createTasksRouter } from "../src/routers/tasks";
import type { WorkerOverrides } from "../src/infra/sessionWorkerComposition";
import { workerWorld } from "./session-worker-support";
import { seedTaskSet } from "./plan-support";

export async function qaCycleWorld(options: Parameters<typeof readySetup>[0] = {}) {
  const world = await readySetup(options);
  const { setup, harness } = world;
  const database = setup.database;
  const hostId = machineIdentity();
  const catalog = new HeartbeatSessionServiceStatus({ hosts: new DrizzleSessionHostDao(database), hostId, now: () => HARNESS_NOW });
  const projects = new DrizzleProjectDao(database);
  const checkouts = new DrizzleLocalCheckoutDao(database, hostId);
  const verifier = new LocalCheckoutService({ checkouts, inspector: new ExecGitCheckoutInspector(), projects, permissions: new DrizzleAccessDao(database) });
  const guard = new TerminalOpenGuard({ env: harness.env, checkouts, verifier, tools: { has: async () => true }, context: harness.context, service: catalog, log: new ConsoleTerminalLog(), codexProbe: new PublishedCodexCatalog(catalog, () => HARNESS_NOW) });
  const service = new QaCycleService({ cycles: new DrizzleReviewCycleDao(database), executionReviews: new DrizzleExecutionReviewDao(database), planning: new DrizzleReviewPlanningSource(database), sessions: new DrizzleTerminalExecutionDao(database), worker: new DrizzleReviewCycleWorkerDao(database), choices: new DrizzleWorktreeChoiceDao(database), projects, guard, agents: REGISTERED_SESSION_AGENTS, catalog, hostId });
  const reviewService = new ReviewCycleService({ cycles: new DrizzleReviewCycleDao(database), executionReviews: new DrizzleExecutionReviewDao(database), taskSets: new TaskSetLoader(new DrizzleTaskSetReadDao(database)), sessions: new DrizzleTerminalExecutionDao(database), choices: new DrizzleWorktreeChoiceDao(database), projects, guard, agents: REGISTERED_SESSION_AGENTS, catalog, hostId, planning: new DrizzleReviewPlanningSource(database) });
  const content = new QaContentService(new DrizzleQaContentDao(database));
  const controller = new QaCycleController({ service, content, repositories: setup.repositoryAccess, tasks: new DrizzleTaskSetReadDao(database), authorization: workAuthorizationFor(setup).workAuthorization });
  const router = createTasksRouter(undefined, undefined, { qa: controller });
  const callerFor = (userId: string) => router.createCaller({ principal: { userId, sessionId: setup.sessionId }, requestId: "qa-test" });
  const input = (overrides: Partial<QaStartInput> = {}): QaStartInput => ({ taskId: setup.taskId, projectId: setup.project.id, actorId: setup.ownerId, requestKey: crypto.randomUUID(), qa: { agent: "claude", model: "opus", effort: "max" }, executor: { agent: "claude", model: "sonnet", effort: "high" }, confirmOpenSessions: false, ...overrides });
  const reviewInput = (overrides: Partial<ReviewStartInput> = {}): ReviewStartInput => ({ taskId: setup.taskId, projectId: setup.project.id, actorId: setup.ownerId, requestKey: crypto.randomUUID(), reviewer: { agent: "claude", model: "opus", effort: "max" }, fixes: { default: { agent: "claude", model: "sonnet", effort: "high" }, byType: [] }, partial: false, allowOpenSessions: false, ...overrides });
  return { ...world, service, reviewService, controller, callerFor, input, reviewInput, hostId };
}

export async function qaCycleWorkerWorld(script: Parameters<typeof workerWorld>[0]["script"], overrides: Partial<WorkerOverrides> = {}) {
  const world = await workerWorld({ script }, { tools: { has: async () => true }, ...overrides });
  await seedTaskSet(world, { ids: Array.from({ length: 7 }, (_value, index) => `task_${String(index + 1).padStart(2, "0")}`) });
  const cycle = await new DrizzleReviewCycleDao(world.setup.database).create({ taskId: world.setup.taskId, projectId: world.setup.project.id, hostId: world.worker.hostId, startedBy: world.setup.ownerId, requestKey: crypto.randomUUID(), reviewer: { agent: "claude", model: "opus", effort: "max" }, executor: { agent: "claude", model: "sonnet", effort: "high" }, tasksFolder: "docs/specs/login", partial: false, basis: "tasks", criteriaId: null, kind: "qa", stepRole: "qa_plan" });
  return { ...world, qaCycle: cycle };
}
