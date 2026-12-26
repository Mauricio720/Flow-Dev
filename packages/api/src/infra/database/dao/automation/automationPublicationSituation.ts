import { desc, eq } from "drizzle-orm";
import type { PublicationSituation } from "../../../../application/services/automation/automationSituationTypes";
import { isUsageLimitNote } from "../../../../application/services/terminal/usageLimitNote";
import type { Database } from "../../client";
import { taskPublications } from "../../schema";
import { standingUsageLimit, stoppedByOperator } from "./automationSessionHalt";

type Publication = typeof taskPublications.$inferSelect;

export async function automationPublication(database: Database, taskId: string): Promise<PublicationSituation | null> {
  const [row] = await database.select().from(taskPublications).where(eq(taskPublications.taskId, taskId)).orderBy(desc(taskPublications.startedAt)).limit(1);
  if (!row) return null;
  const { id, requestKey, prUrl, finishedAt } = row;
  const blocked = row.state === "blocked";
  const [usageLimited, endedByOperator] = blocked ? await Promise.all([usageLimit(database, row), stoppedByOperator(database, row.sessionId)]) : [null, false];
  return { id, requestKey, state: row.state as PublicationSituation["state"], prUrl, failure: row.reason, finishedAt, usageLimited, endedByOperator };
}

async function usageLimit(database: Database, row: Publication) {
  if (row.reason && isUsageLimitNote(row.reason)) return row.reason;
  const note = row.sessionId ? await standingUsageLimit(database, row.sessionId) : null;
  return note && note.at >= row.startedAt ? note.content : null;
}
