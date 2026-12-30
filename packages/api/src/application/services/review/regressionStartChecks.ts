import type { TerminalExecutionDao } from "../../database/dao/terminalExecutionDao";
import type { WorktreeChoiceDao } from "../../database/dao/worktreeChoiceDao";
import type { ReviewCycleDao } from "../../database/dao/reviewCycleDao";
import type { AgentChoice, SessionAgent } from "../../terminal/sessionAgentCatalog";
import { isActiveSession } from "../../terminal/terminalSessionStatus";
import type { SessionCatalogStatus } from "../terminal/sessionServiceStatus";
import type { TerminalOpenGuard } from "../terminal/terminalOpenGuard";
import { requireOpenWork } from "../worktrees/worktreeRules";
import { requireNoCycle, requireSessionConfirmation, requireStageCheckout, type StageCheckoutDeps } from "./qaStartChecks";
import { resolveQaBase, type QaBase, type QaBaseDeps } from "./qaStartBase";
import { requireReviewChoices } from "./reviewStartChecks";
import { TaskError } from "../tasks/taskErrors";
import type { ReviewCycleRecord } from "../../database/dao/reviewCycleDao";
import type { WorkCodeService } from "../worktrees/workCodeService";
import { regressionProfile } from "./cycleProfiles/regressionProfile";
import { isDecidedRegression, regressionCodeSituation } from "./regressionCycleView";
import type { ReviewAction } from "./reviewCycleTypes";

export type RegressionStartInput = { taskId: string; projectId: string; actorId: string; requestKey: string; runner: AgentChoice; executor: AgentChoice; confirmOpenSessions: boolean };
export type RegressionChoiceDeps = { guard: Pick<TerminalOpenGuard, "assertTools">; agents: ReadonlySet<SessionAgent>; catalog: Pick<SessionCatalogStatus, "codexStatus"> };
export type RegressionStartDeps = Omit<QaBaseDeps, "cycles"> & RegressionChoiceDeps & StageCheckoutDeps & { cycles: Pick<ReviewCycleDao, "findOpen" | "findLatestByKind">; sessions: Pick<TerminalExecutionDao, "sessionsOf">; choices: Pick<WorktreeChoiceDao, "state"> };

export async function requireStartableRegression(deps: RegressionStartDeps, input: RegressionStartInput): Promise<QaBase> {
  requireOpenWork(await deps.choices.state(input.taskId));
  const [active, sessions] = await Promise.all([deps.cycles.findOpen(input.taskId), deps.sessions.sessionsOf(input.taskId)]);
  requireNoCycle(active);
  const base = await resolveQaBase(deps, input.taskId, "regression_gate_closed");
  requireSessionConfirmation(sessions.filter((session) => isActiveSession(session.status)).length, input.confirmOpenSessions);
  await requireRegressionChoices(deps, input);
  await requireStageCheckout(deps, input);
  return base;
}

export function requireRegressionChoices(deps: RegressionChoiceDeps, input: { taskId: string; runner: AgentChoice; executor: AgentChoice }) {
  return requireReviewChoices({ guard: deps.guard, agents: deps.agents, catalog: deps.catalog, taskId: input.taskId, choices: [{ choice: input.runner }, { choice: input.executor }] });
}

export async function requireRegressionAction(code: Pick<WorkCodeService, "current">, cycle: ReviewCycleRecord, action: ReviewAction) {
  if (!regressionProfile.rules.allowedActions(cycle.state, cycle.stepRole === "integrate" ? cycle.stepRole : "regression").includes(action)) throw new TaskError("review_action_invalid");
  if (!isDecidedRegression(cycle.state)) return;
  if (action !== "accept" || (await regressionCodeSituation(code, cycle)) !== "changed") throw new TaskError("review_action_invalid");
}
