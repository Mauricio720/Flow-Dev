import { eq } from "drizzle-orm";
import { RegressionCycleService } from "../src/application/services/review/regressionCycleService";
import type { RegressionStartInput } from "../src/application/services/review/regressionStartChecks";
import { HeartbeatSessionServiceStatus } from "../src/application/services/terminal/sessionServiceStatus";
import { TerminalOpenGuard } from "../src/application/services/terminal/terminalOpenGuard";
import { ConsoleTerminalLog } from "../src/application/services/terminal/terminalLaunchLog";
import { LocalCheckoutService } from "../src/application/services/projects/localCheckoutService";
import { PublishedCodexCatalog } from "../src/application/services/terminal/publishedCodexCatalog";
import { DrizzleExecutionReviewDao } from "../src/infra/database/dao/execution-review/drizzleExecutionReviewDao";
import { DrizzleReviewCycleDao } from "../src/infra/database/dao/review/drizzleReviewCycleDao";
import { DrizzleReviewCycleWorkerDao } from "../src/infra/database/dao/review/drizzleReviewCycleWorkerDao";
import { createWorkCodeService } from "../src/infra/workCodeComposition";
import { DrizzleReviewPlanningSource } from "../src/infra/database/dao/review/drizzleReviewPlanningSource";
import { DrizzleTerminalExecutionDao } from "../src/infra/database/dao/terminal/drizzleTerminalExecutionDao";
import { DrizzleWorktreeChoiceDao } from "../src/infra/database/dao/worktrees/drizzleWorktreeChoiceDao";
import { DrizzleProjectDao } from "../src/infra/database/dao/projects/drizzleProjectDao";
import { DrizzleLocalCheckoutDao } from "../src/infra/database/dao/projects/drizzleLocalCheckoutDao";
import { DrizzleAccessDao } from "../src/infra/database/dao/drizzleAccessDao";
import { DrizzleSessionHostDao } from "../src/infra/database/dao/terminal/drizzleSessionHostDao";
import { ExecGitCheckoutInspector } from "../src/infra/terminal/execGitCheckoutInspector";
import { REGISTERED_SESSION_AGENTS } from "../src/infra/registeredSessionAgents";
import { taskReviewCycles } from "../src/infra/database/schema";
import { qaCycleWorld } from "./qa-cycle-support";
import { HARNESS_NOW } from "./terminal-harness";

export const RUNNER = { agent: "claude" as const, model: "opus", effort: "max" };
export const FIXER = { agent: "claude" as const, model: "sonnet", effort: "high" };

export async function regressionApiWorld(options: Parameters<typeof qaCycleWorld>[0] = {}) {
  const world = await qaCycleWorld(options);
  const deps = regressionDeps(world);
  const service = new RegressionCycleService(deps);
  const input = (overrides: Partial<RegressionStartInput> = {}): RegressionStartInput => ({ taskId: world.setup.taskId, projectId: world.setup.project.id, actorId: world.setup.ownerId, requestKey: crypto.randomUUID(), runner: RUNNER, executor: FIXER, confirmOpenSessions: false, ...overrides });
  const cyclesOfKind = (kind: string) => world.setup.database.select().from(taskReviewCycles).where(eq(taskReviewCycles.kind, kind));
  return { ...world, regression: service, regressionDeps: deps, regressionInput: input, cyclesOfKind };
}

export type RegressionApiWorld = Awaited<ReturnType<typeof regressionApiWorld>>;

function regressionDeps(world: Awaited<ReturnType<typeof qaCycleWorld>>) {
  const database = world.setup.database;
  const catalog = new HeartbeatSessionServiceStatus({ hosts: new DrizzleSessionHostDao(database), hostId: world.hostId, now: () => HARNESS_NOW });
  const projects = new DrizzleProjectDao(database);
  const checkouts = new DrizzleLocalCheckoutDao(database, world.hostId);
  const verifier = new LocalCheckoutService({ checkouts, inspector: new ExecGitCheckoutInspector(), projects, permissions: new DrizzleAccessDao(database) });
  const guard = new TerminalOpenGuard({ env: world.harness.env, checkouts, verifier, tools: { has: async () => true }, context: world.harness.context, service: catalog, log: new ConsoleTerminalLog(), codexProbe: new PublishedCodexCatalog(catalog, () => HARNESS_NOW) });
  return { cycles: new DrizzleReviewCycleDao(database), executionReviews: new DrizzleExecutionReviewDao(database), planning: new DrizzleReviewPlanningSource(database), sessions: new DrizzleTerminalExecutionDao(database), choices: new DrizzleWorktreeChoiceDao(database), projects, guard, agents: REGISTERED_SESSION_AGENTS, catalog, hostId: world.hostId, worker: new DrizzleReviewCycleWorkerDao(database), code: createWorkCodeService(database) };
}
