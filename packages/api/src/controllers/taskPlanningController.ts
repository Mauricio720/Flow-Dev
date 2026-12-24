import type { PlanningRoute } from "../application/services/tasks/planningContracts";
import type { PlanningService } from "../application/services/tasks/planningService";
import type { OperateOptions, WorkAuthorization } from "../application/services/assigned-issues/workAuthorization";
import { TaskError } from "../application/services/tasks/taskErrors";
import type { SessionPrincipal } from "../context";
import { finishPlanningCommand } from "./planningEvents";

type Scope = { projectId: string; taskId: string };
type Command = Scope & { requestKey: string; expectedVersion: number };
type Review = Command & { decisionId: string; expectedDecisionVersion: number };
const REANALYZE_SOURCE: OperateOptions = { currentSource: true, refreshSource: true, action: "planning.reanalyze" };

export class TaskPlanningController {
  constructor(private readonly planning: PlanningService, private readonly authorization: Pick<WorkAuthorization, "requireOperate" | "requireRead">) {}

  async start(actor: SessionPrincipal, input: Command) {
    await this.requireOperator(actor, input, { ...REANALYZE_SOURCE, action: "planning.start" });
    const result = await this.planning.start({ ...input, actorUserId: actor.userId, sessionId: requireSession(actor) });
    return finishPlanningCommand("planning.accepted", input.requestKey, result);
  }

  async retry(actor: SessionPrincipal, input: Command & { failedOperationId: string }) {
    await this.requireOperator(actor, input, { currentSource: true, action: "planning.retry" });
    const result = await this.planning.retry({ ...input, actorUserId: actor.userId, sessionId: requireSession(actor) });
    return finishPlanningCommand("planning.accepted", input.requestKey, result);
  }

  async replan(actor: SessionPrincipal, input: Command) {
    await this.requireOperator(actor, input, REANALYZE_SOURCE);
    const result = await this.planning.replan({ ...input, actorUserId: actor.userId, sessionId: requireSession(actor) });
    return finishPlanningCommand("planning.accepted", input.requestKey, result);
  }

  async selectRoute(actor: SessionPrincipal, input: Review & { selectedRoute: PlanningRoute }) {
    await this.requireOperator(actor, input, { currentSource: true, action: "planning.route.select" });
    const result = await this.planning.selectRoute({ ...input, actorUserId: actor.userId });
    return finishPlanningCommand("planning.route_saved", input.requestKey, result);
  }

  async approve(actor: SessionPrincipal, input: Review & { reviewedRoute: PlanningRoute }) {
    await this.requireOperator(actor, input, { currentSource: true, action: "planning.approve" });
    const result = await this.planning.approve({ ...input, actorUserId: actor.userId });
    return finishPlanningCommand("planning.approved", input.requestKey, result);
  }

  async submission(actor: SessionPrincipal, input: Scope & { action: string; requestKey: string }) {
    await this.authorization.requireRead({ ...input, actorId: actor.userId });
    return this.planning.submission({ ...input, actorUserId: actor.userId });
  }

  private requireOperator(actor: SessionPrincipal, scope: Scope, options: OperateOptions) {
    return this.authorization.requireOperate({ projectId: scope.projectId, taskId: scope.taskId, actorId: actor.userId }, options);
  }
}

function requireSession(actor: SessionPrincipal) {
  if (!actor.sessionId) throw new TaskError("session_required");
  return actor.sessionId;
}
