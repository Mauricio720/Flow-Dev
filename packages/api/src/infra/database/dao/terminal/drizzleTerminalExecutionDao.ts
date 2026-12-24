import { and, desc, eq, lt } from "drizzle-orm";
import type { ExecutionSessionRow, ExecutionSwitchChoice, TerminalExecutionDao } from "../../../../application/database/dao/terminalExecutionDao";
import type { SessionAgent } from "../../../../application/terminal/sessionAgentCatalog";
import type { SessionPurposeKind } from "../../../../application/terminal/sessionPurposeKind";
import type { PlanningRoute } from "../../../../application/services/tasks/planningContracts";
import { CONFIRMED_ROUTE_SWITCH_STATUS } from "../../../../application/terminal/routeSwitch";
import type { SessionRuntimeKind } from "../../../../application/terminal/sessionInteraction";
import type { TerminalSessionStatus } from "../../../../application/terminal/terminalSessionStatus";
import type { Database } from "../../client";
import { agentAccounts, taskRouteSwitches, taskTerminalSessions, users } from "../../schema";
import { queryFixLabels } from "./terminalFixLabelQuery";
import { EXECUTION_TOKEN_COLUMNS, executionTokensOf } from "./terminalExecutionTokens";
import { queryArtifactSummaries, queryAttachments, queryEventCounts, queryRecentEvents } from "./terminalExecutionQueries";

const OPENING_STATUS = "opening";
const UNCONFIRMED_STATUS = "unconfirmed";
const REVIEW_EXECUTE_PURPOSE = "review_execute";

export class DrizzleTerminalExecutionDao implements TerminalExecutionDao {
  constructor(private readonly database: Database) {}

  async sessionsOf(taskId: string): Promise<ExecutionSessionRow[]> {
    const rows = await this.database.select({ id: taskTerminalSessions.id, status: taskTerminalSessions.status, runtime: taskTerminalSessions.runtime, route: taskTerminalSessions.route, name: users.name, displayName: users.displayName, openedAt: taskTerminalSessions.openedAt, lastSignalAt: taskTerminalSessions.lastSignalAt, endedAt: taskTerminalSessions.endedAt, droppedEvents: taskTerminalSessions.droppedEvents, filesRemovedAt: taskTerminalSessions.filesRemovedAt, purpose: taskTerminalSessions.purpose, planItemId: taskTerminalSessions.planItemId, agent: taskTerminalSessions.agent, continuesSessionId: taskTerminalSessions.continuesSessionId, accountId: taskTerminalSessions.agentAccountId, accountLabel: agentAccounts.label, accountOwnerUserId: agentAccounts.ownerUserId, accountRemovedAt: agentAccounts.removedAt, model: taskTerminalSessions.model, effort: taskTerminalSessions.effort, ...EXECUTION_TOKEN_COLUMNS }).from(taskTerminalSessions).innerJoin(users, eq(users.id, taskTerminalSessions.userId)).leftJoin(agentAccounts, eq(agentAccounts.id, taskTerminalSessions.agentAccountId)).where(eq(taskTerminalSessions.taskId, taskId)).orderBy(desc(taskTerminalSessions.openedAt));
    const switched = rows.length ? await this.confirmedSwitches(taskId) : new Map<string, ExecutionSwitchChoice>();
    const fixLabels = await queryFixLabels(this.database, rows.filter((row) => row.purpose === REVIEW_EXECUTE_PURPOSE).map((row) => row.id));
    return rows.map(({ name, displayName, tokensInput, tokensCacheRead, tokensCacheWrite, tokensOutput, tokensAt, ...row }) => ({ ...row, tokens: executionTokensOf({ tokensInput, tokensCacheRead, tokensCacheWrite, tokensOutput, tokensAt }), fixLabel: fixLabels.get(row.id) ?? null, switchedTo: switched.has(row.id) ? "direct_execution" as const : null, switchChoice: switched.get(row.id) ?? null, status: row.status as TerminalSessionStatus, runtime: row.runtime as SessionRuntimeKind, route: row.route as PlanningRoute, purpose: row.purpose as SessionPurposeKind, agent: row.agent as SessionAgent, userName: displayName ?? name }));
  }

  private async confirmedSwitches(taskId: string) {
    const rows = await this.database.select({ sessionId: taskRouteSwitches.sessionId, previousModel: taskRouteSwitches.previousModel, previousEffort: taskRouteSwitches.previousEffort, chosenModel: taskRouteSwitches.chosenModel, chosenEffort: taskRouteSwitches.chosenEffort }).from(taskRouteSwitches).where(and(eq(taskRouteSwitches.taskId, taskId), eq(taskRouteSwitches.status, CONFIRMED_ROUTE_SWITCH_STATUS)));
    return new Map(rows.map(({ sessionId, ...choice }) => [sessionId, choice]));
  }

  recentEvents(sessionIds: string[], limit: number) {
    return queryRecentEvents(this.database, sessionIds, limit);
  }

  eventCounts(sessionIds: string[]) {
    return queryEventCounts(this.database, sessionIds);
  }

  attachmentsOf(sessionIds: string[]) {
    return queryAttachments(this.database, sessionIds);
  }

  artifactSummaries(taskId: string) {
    return queryArtifactSummaries(this.database, taskId);
  }

  async expireUnconfirmed(scope: { projectId: string; taskId: string }, before: Date) {
    const filter = and(eq(taskTerminalSessions.projectId, scope.projectId), eq(taskTerminalSessions.taskId, scope.taskId), eq(taskTerminalSessions.status, OPENING_STATUS), lt(taskTerminalSessions.openedAt, before));
    await this.database.update(taskTerminalSessions).set({ status: UNCONFIRMED_STATUS }).where(filter);
  }
}
