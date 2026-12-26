import { asc, eq } from "drizzle-orm";
import { taskPublications, taskReviewCycles, taskTerminalSessions, taskTerminalRequests, notificationInbox } from "../src/infra/database/schema";
import { automationRow, historyOf, pauseNotices } from "./automation-engine-support";
import type { controllers } from "./automation-world-support";
import type { WorkerWorld } from "./session-worker-support";

export type LiveBase = WorkerWorld & ReturnType<typeof controllers>;

export function liveReads(world: LiveBase) {
  const { database, taskId } = world.setup;
  const cycles = (kind?: "review" | "qa" | "regression") => database.select().from(taskReviewCycles).where(eq(taskReviewCycles.taskId, taskId)).orderBy(asc(taskReviewCycles.startedAt)).then((rows) => rows.filter((row) => !kind || row.kind === kind));
  const sessions = (purpose?: string) => database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.taskId, taskId)).orderBy(asc(taskTerminalSessions.openedAt)).then((rows) => rows.filter((row) => !purpose || row.purpose === purpose));
  const publications = () => database.select().from(taskPublications).where(eq(taskPublications.taskId, taskId)).orderBy(asc(taskPublications.startedAt));
  const automation = () => automationRow(world);
  const history = () => historyOf(world);
  const pauses = () => pauseNotices(world);
  const inbox = async () => (await database.select().from(notificationInbox).orderBy(asc(notificationInbox.createdAt))).map((row) => row.kind);
  const requests = () => database.select().from(taskTerminalRequests);
  return { requests, cycles, sessions, publications, automation, history, pauses, inbox };
}
