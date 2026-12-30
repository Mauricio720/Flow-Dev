import { and, eq, inArray, isNull, notInArray, or } from "drizzle-orm";
import { taskBaseIntegrations } from "../../schema/tasks/baseIntegrations";
import { taskReviewCycles } from "../../schema/tasks/reviewCycles";
import { taskTerminalSessions } from "../../schema";
import type { Database } from "../../client";

const ABANDONING_STATES = ["failed", "stopped"];
const FINAL_SESSION_STATES = ["ended", "launch_failed"];
const WRITING_SESSION_STATES = ["opening", "running", "unconfirmed"];

export async function listAbandonedIntegrations(database: Database, hostId: string) {
  const settled = or(isNull(taskTerminalSessions.id), inArray(taskTerminalSessions.status, FINAL_SESSION_STATES), and(eq(taskReviewCycles.state, "failed"), notInArray(taskTerminalSessions.status, WRITING_SESSION_STATES)));
  const rows = await database.select({ taskId: taskBaseIntegrations.taskId, projectId: taskReviewCycles.projectId, cycleId: taskReviewCycles.id, operatorId: taskReviewCycles.startedBy, failure: taskReviewCycles.failure })
    .from(taskBaseIntegrations)
    .innerJoin(taskReviewCycles, eq(taskReviewCycles.id, taskBaseIntegrations.cycleId))
    .leftJoin(taskTerminalSessions, eq(taskTerminalSessions.id, taskReviewCycles.executeSessionId))
    .where(and(eq(taskReviewCycles.hostId, hostId), eq(taskBaseIntegrations.result, "resolving"), inArray(taskReviewCycles.state, ABANDONING_STATES), settled));
  return rows;
}
