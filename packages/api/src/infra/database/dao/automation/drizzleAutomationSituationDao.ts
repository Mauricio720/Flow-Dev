import { and, desc, eq, exists, inArray, isNull } from "drizzle-orm";
import type { AutomationSituationDao, AutomationSituationSnapshot } from "../../../../application/database/dao/automationSituationDao";
import { effectiveRoute } from "../../../../application/services/tasks/routeSwitchRules";
import type { Database } from "../../client";
import { taskManualTestGuides, taskPlanningDecisions, taskRouteSwitches, taskSessionPlanRuns, taskSessionPlans, taskTerminalMessages, taskTerminalRequests, taskTerminalSessions } from "../../schema";
import { DrizzleExecutionPlanDao } from "../plans/drizzleExecutionPlanDao";
import { automationBaseConflict } from "./automationBaseConflictSituation";
import { automationCycle } from "./automationCycleSituation";
import { directExecution, planExecution } from "./automationExecutionSituation";
import { automationPublication } from "./automationPublicationSituation";
import { ACTIVE_SESSION_STATUSES } from "./automationSessionHalt";

const PENDING = "pending";
const COMPLETED_RUN = "completed";

export class DrizzleAutomationSituationDao implements AutomationSituationDao {
  constructor(private readonly database: Database) {}
  async read(input: { taskId: string; projectId: string }): Promise<AutomationSituationSnapshot> {
    const { database } = this;
    const { taskId } = input;
    const [route, sessions, review, qa, regression, publication, guide, conflict] = await Promise.all([
      this.route(taskId), this.sessions(taskId), automationCycle(database, { taskId, kind: "review" }), automationCycle(database, { taskId, kind: "qa" }), automationCycle(database, { taskId, kind: "regression" }), automationPublication(database, taskId), this.guide(taskId), automationBaseConflict(database, taskId),
    ]);
    const direct = route === "direct_execution";
    const { execution, plan } = direct ? { execution: await directExecution(database, taskId), plan: null } : await this.plan(taskId);
    const active = sessions.find((session) => ACTIVE_SESSION_STATUSES.includes(session.status));
    const pendingRequest = sessions.find((session) => session.pending)?.id;
    const busy = Boolean(active || pendingRequest || sessions.some((session) => session.queuedMessage) || guide || [review, qa, regression].some((cycle) => cycle?.pending));
    const baseConflict = conflict && (!regression?.endedAt || conflict.createdAt > regression.endedAt) ? { files: conflict.files, at: conflict.createdAt } : null;
    return { route: direct ? "direct" : "plan", busy, needsAnswer: sessions.some((session) => session.needsAnswer), sessionId: pendingRequest ?? active?.id ?? execution.sessionId, execution, review, qa, regression, publication, baseConflict, plan };
  }
  private async route(taskId: string) {
    const [decision] = await this.database.select().from(taskPlanningDecisions).where(eq(taskPlanningDecisions.taskId, taskId)).orderBy(desc(taskPlanningDecisions.createdAt)).limit(1);
    if (decision?.status !== "approved") return "tech_spec";
    const switched = await this.confirmedSwitch(taskId, decision.id);
    return effectiveRoute({ approvedRoute: decision.selectedRoute as "prd" | "tech_spec" | "direct_execution", currentDecisionId: decision.id, confirmedSwitch: switched });
  }
  private async confirmedSwitch(taskId: string, planningDecisionId: string) { const [row] = await this.database.select({ planningDecisionId: taskRouteSwitches.planningDecisionId }).from(taskRouteSwitches).where(and(eq(taskRouteSwitches.taskId, taskId), eq(taskRouteSwitches.planningDecisionId, planningDecisionId), eq(taskRouteSwitches.status, "confirmed"))).limit(1); return row ?? null; }
  private async sessions(taskId: string) {
    const pending = this.database.select({ id: taskTerminalRequests.id }).from(taskTerminalRequests).where(and(eq(taskTerminalRequests.sessionId, taskTerminalSessions.id), eq(taskTerminalRequests.status, PENDING)));
    const answer = this.database.select({ id: taskTerminalRequests.id }).from(taskTerminalRequests).where(and(eq(taskTerminalRequests.sessionId, taskTerminalSessions.id), eq(taskTerminalRequests.status, PENDING), inArray(taskTerminalRequests.kind, ["question", "permission"])));
    const queued = this.database.select({ id: taskTerminalMessages.id }).from(taskTerminalMessages).where(and(eq(taskTerminalMessages.sessionId, taskTerminalSessions.id), eq(taskTerminalMessages.role, "user"), isNull(taskTerminalMessages.deliveredAt), eq(taskTerminalMessages.undelivered, false)));
    return this.database.select({ id: taskTerminalSessions.id, status: taskTerminalSessions.status, pending: exists(pending), needsAnswer: exists(answer), queuedMessage: exists(queued) }).from(taskTerminalSessions).where(eq(taskTerminalSessions.taskId, taskId)).orderBy(desc(taskTerminalSessions.openedAt));
  }
  private async plan(taskId: string) {
    const [row] = await this.database.select({ run: taskSessionPlanRuns }).from(taskSessionPlanRuns).innerJoin(taskSessionPlans, eq(taskSessionPlans.id, taskSessionPlanRuns.planId)).where(eq(taskSessionPlans.taskId, taskId)).limit(1);
    const plan = row?.run.state === COMPLETED_RUN ? await new DrizzleExecutionPlanDao(this.database).find(taskId) : null;
    return { execution: await planExecution(this.database, row?.run ?? null), plan };
  }
  private async guide(taskId: string) { const [row] = await this.database.select({ id: taskManualTestGuides.id }).from(taskManualTestGuides).where(and(eq(taskManualTestGuides.taskId, taskId), inArray(taskManualTestGuides.state, ["queued", "generating"]))).limit(1); return row ?? null; }
}
