import { and, desc, eq, inArray } from "drizzle-orm";
import type { PlanningRoute } from "../../../../application/services/tasks/planningContracts";
import { effectiveRoute } from "../../../../application/services/tasks/routeSwitchRules";
import { CONFIRMED_ROUTE_SWITCH_STATUS } from "../../../../application/terminal/routeSwitch";
import { taskPlanningDecisions, taskRouteSwitches } from "../../schema";
import type { Database } from "../../client";
import type { WorkProgressFacts } from "../../../../application/services/assigned-issues/workProgressContracts";
import { readReviewProgress } from "./reviewProgressReads";
import { readSessionProgress } from "./sessionProgressReads";
import { readTaskSetProgress } from "./taskSetProgressReads";

type ActiveFactInput = { taskId: string; planningStatus: string | null };

async function readRoutes(database: Database, taskIds: string[]) {
  const rows = await database.selectDistinctOn([taskPlanningDecisions.taskId], { taskId: taskPlanningDecisions.taskId, decisionId: taskPlanningDecisions.id, route: taskPlanningDecisions.selectedRoute, switchId: taskRouteSwitches.id }).from(taskPlanningDecisions).leftJoin(taskRouteSwitches, and(eq(taskRouteSwitches.planningDecisionId, taskPlanningDecisions.id), eq(taskRouteSwitches.status, CONFIRMED_ROUTE_SWITCH_STATUS))).where(inArray(taskPlanningDecisions.taskId, taskIds)).orderBy(taskPlanningDecisions.taskId, desc(taskPlanningDecisions.createdAt));
  return new Map(rows.map((row) => [row.taskId, effectiveRoute({ approvedRoute: row.route as PlanningRoute, currentDecisionId: row.decisionId, confirmedSwitch: row.switchId ? { planningDecisionId: row.decisionId } : null })]));
}

export async function readProgressFacts(database: Database, items: ActiveFactInput[]): Promise<Map<string, WorkProgressFacts>> {
  if (items.length === 0) return new Map();
  const taskIds = items.map((item) => item.taskId);
  const [routes, reviews, sessions, taskSets] = await Promise.all([readRoutes(database, taskIds), readReviewProgress(database, taskIds), readSessionProgress(database, taskIds), readTaskSetProgress(database, taskIds)]);
  return new Map(items.map(({ taskId, planningStatus }) => [taskId, { route: routes.get(taskId) ?? null, planningStatus, review: reviews.get(taskId) ?? null, latestSession: sessions.get(taskId)?.latest ?? null, hasActiveSession: sessions.get(taskId)?.hasActiveSession ?? false, taskSet: taskSets.get(taskId)?.taskSet ?? null, hasSpec: taskSets.get(taskId)?.hasSpec ?? false }]));
}
