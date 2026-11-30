import { inArray } from "drizzle-orm";
import type { Database } from "../../client";
import { taskReviewFixBatches, taskReviewFixLabels } from "../../schema";

export async function queryFixLabels(database: Database, sessionIds: string[]) {
  if (sessionIds.length === 0) return new Map<string, string>();
  const [labels, batches] = await Promise.all([
    database.select({ sessionId: taskReviewFixLabels.sessionId, label: taskReviewFixLabels.label }).from(taskReviewFixLabels).where(inArray(taskReviewFixLabels.sessionId, sessionIds)),
    database.select({ sessionId: taskReviewFixBatches.sessionId, label: taskReviewFixBatches.label }).from(taskReviewFixBatches).where(inArray(taskReviewFixBatches.sessionId, sessionIds)),
  ]);
  return new Map([...batches, ...labels].flatMap(({ sessionId, label }) => sessionId ? [[sessionId, label] as const] : []));
}
