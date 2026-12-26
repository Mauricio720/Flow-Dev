import { and, eq, exists, inArray, isNotNull, isNull, ne, notInArray, or } from "drizzle-orm";
import { AUTOMATION_BLOCKER_LABEL, CYCLE_BLOCKER_LABEL, GUIDE_BLOCKER_LABEL, PLAN_BLOCKER_LABEL, PUBLICATION_BLOCKER_LABEL, SESSION_BLOCKER_LABEL } from "../../../../application/services/machines/transferCopy";
import type { TransferBlocker } from "../../../../application/services/machines/transferTypes";
import { FINAL_SESSION_STATUSES } from "../../../../application/terminal/terminalSessionStatus";
import type { Database } from "../../client";
import { taskAutomations, taskManualTestGuides, taskPublications, taskReviewCycles, taskSessionPlanRuns, taskSessionPlans, taskTerminalMessages, taskTerminalSessions } from "../../schema";

const sessions = taskTerminalSessions;
const messages = taskTerminalMessages;
const cycles = taskReviewCycles;
const guides = taskManualTestGuides;

async function sessionBlockers(database: Database, taskId: string): Promise<TransferBlocker[]> {
  const queued = database.select({ id: messages.id }).from(messages).where(and(eq(messages.sessionId, sessions.id), eq(messages.role, "user"), isNull(messages.deliveredAt), eq(messages.undelivered, false)));
  const busy = or(ne(sessions.status, "interrupted"), exists(queued));
  const rows = await database.select({ status: sessions.status }).from(sessions).where(and(eq(sessions.taskId, taskId), notInArray(sessions.status, [...FINAL_SESSION_STATUSES]), busy));
  return rows.map((row) => ({ kind: "session", label: SESSION_BLOCKER_LABEL[row.status]! }));
}

async function planBlockers(database: Database, taskId: string): Promise<TransferBlocker[]> {
  const running = and(eq(taskSessionPlans.taskId, taskId), eq(taskSessionPlanRuns.state, "running"));
  const rows = await database.select({ id: taskSessionPlanRuns.id }).from(taskSessionPlanRuns).innerJoin(taskSessionPlans, eq(taskSessionPlans.id, taskSessionPlanRuns.planId)).where(running);
  return rows.map(() => ({ kind: "plan", label: PLAN_BLOCKER_LABEL }));
}

async function cycleBlockers(database: Database, taskId: string): Promise<TransferBlocker[]> {
  const active = or(inArray(cycles.state, ["reviewing", "executing"]), isNotNull(cycles.pendingAction));
  const rows = await database.select({ kind: cycles.kind }).from(cycles).where(and(eq(cycles.taskId, taskId), active));
  return rows.map((row) => ({ kind: "cycle", label: CYCLE_BLOCKER_LABEL[row.kind]! }));
}

async function publicationBlockers(database: Database, taskId: string): Promise<TransferBlocker[]> {
  const rows = await database.select({ id: taskPublications.id }).from(taskPublications).where(and(eq(taskPublications.taskId, taskId), eq(taskPublications.state, "publishing")));
  return rows.map(() => ({ kind: "publication", label: PUBLICATION_BLOCKER_LABEL }));
}

async function guideBlockers(database: Database, taskId: string): Promise<TransferBlocker[]> {
  const rows = await database.select({ state: guides.state }).from(guides).where(and(eq(guides.taskId, taskId), inArray(guides.state, ["queued", "generating"])));
  return rows.map((row) => ({ kind: "guide", label: GUIDE_BLOCKER_LABEL[row.state]! }));
}

async function automationBlockers(database: Database, taskId: string): Promise<TransferBlocker[]> {
  const rows = await database.select({ id: taskAutomations.id }).from(taskAutomations).where(and(eq(taskAutomations.taskId, taskId), eq(taskAutomations.state, "running")));
  return rows.map(() => ({ kind: "automation", label: AUTOMATION_BLOCKER_LABEL }));
}

const READERS = [sessionBlockers, planBlockers, cycleBlockers, publicationBlockers, guideBlockers, automationBlockers];

export class TransferBlockersReader {
  async read(database: Database, taskId: string): Promise<TransferBlocker[]> {
    const found: TransferBlocker[] = [];
    for (const reader of READERS) found.push(...await reader(database, taskId));
    return found;
  }
}
