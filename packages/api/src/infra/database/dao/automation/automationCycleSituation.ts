import { and, desc, eq } from "drizzle-orm";
import { isUsageLimitNote } from "../../../../application/services/terminal/usageLimitNote";
import type { Database } from "../../client";
import { taskReviewCycles } from "../../schema";
import { stoppedByOperator } from "./automationSessionHalt";

const EXECUTE_ROLE = "execute";
const FAILED_STATE = "failed";

type CycleRead = { taskId: string; kind: "review" | "qa" | "regression" };
type Cycle = typeof taskReviewCycles.$inferSelect;

export async function automationCycle(database: Database, { taskId, kind }: CycleRead) {
  const [row] = await database.select().from(taskReviewCycles).where(and(eq(taskReviewCycles.taskId, taskId), eq(taskReviewCycles.kind, kind))).orderBy(desc(taskReviewCycles.startedAt)).limit(1);
  return row ? cycleSituation(row, await stepStopped(database, row)) : null;
}

function stepStopped(database: Database, row: Cycle) {
  if (row.state !== FAILED_STATE) return false;
  return stoppedByOperator(database, row.stepRole === EXECUTE_ROLE ? row.executeSessionId : row.reviewSessionId);
}

function cycleSituation(row: Cycle, stopped: boolean) {
  const usageLimited = row.failure && isUsageLimitNote(row.failure) ? row.failure : null;
  const { id, state, round, revision, partial, failure, failureCode, stopReason, startedAt, endedAt, updatedAt, codeTree } = row;
  return { id, state, round, revision, pending: row.pendingAction, partial, failure, failureCode, usageLimited, endedByOperator: stopped || row.endedBy !== null, stopReason, startedAt, endedAt, updatedAt, codeTree };
}
