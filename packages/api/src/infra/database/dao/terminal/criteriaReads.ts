import { and, desc, eq, gt, isNull } from "drizzle-orm";
import type { CapturedCriteria, CriteriaProposalContext, CriteriaRecord, InsertPendingCriteriaInput } from "../../../../application/database/dao/criteriaDao";
import type { PlanningRoute } from "../../../../application/services/tasks/planningContracts";
import { APPROVED_CRITERIA_STATUS, PENDING_CRITERIA_STATUS, type CriteriaStatus } from "../../../../application/terminal/acceptanceCriteria";
import { CONFIRMED_ROUTE_SWITCH_STATUS } from "../../../../application/terminal/routeSwitch";
import type { SessionPurposeKind } from "../../../../application/terminal/sessionPurposeKind";
import type { TerminalSessionStatus } from "../../../../application/terminal/terminalSessionStatus";
import type { Database } from "../../client";
import { taskAcceptanceCriteria, taskArtifacts, taskRouteSwitches, taskTerminalSessions, tasks, users } from "../../schema";

const NO_VERSION = 0;
type Filter = ReturnType<typeof eq> | ReturnType<typeof and>;

function toRecord(row: { record: typeof taskAcceptanceCriteria.$inferSelect; name: string | null; displayName: string | null }): CriteriaRecord {
  return { ...row.record, status: row.record.status as CriteriaStatus, decidedByName: row.displayName ?? row.name };
}

export async function findCriteria(database: Database, filter: Filter): Promise<CriteriaRecord | null> {
  const [row] = await database.select({ record: taskAcceptanceCriteria, name: users.name, displayName: users.displayName }).from(taskAcceptanceCriteria).leftJoin(users, eq(users.id, taskAcceptanceCriteria.decidedByUserId)).where(filter).limit(1);
  return row ? toRecord(row) : null;
}

export async function listCriteria(database: Database, filter: Filter): Promise<CriteriaRecord[]> {
  const rows = await database.select({ record: taskAcceptanceCriteria, name: users.name, displayName: users.displayName }).from(taskAcceptanceCriteria).leftJoin(users, eq(users.id, taskAcceptanceCriteria.decidedByUserId)).where(filter).orderBy(taskAcceptanceCriteria.proposedAt, taskAcceptanceCriteria.id);
  return rows.map(toRecord);
}

export function findApprovedForDecision(database: Database, planningDecisionId: string) {
  return findCriteria(database, and(eq(taskAcceptanceCriteria.planningDecisionId, planningDecisionId), eq(taskAcceptanceCriteria.status, APPROVED_CRITERIA_STATUS)));
}

async function switchConfirmedInSession(database: Database, sessionId: string, decisionId: string) {
  const rows = await database.select({ id: taskRouteSwitches.id }).from(taskRouteSwitches).where(and(eq(taskRouteSwitches.sessionId, sessionId), eq(taskRouteSwitches.planningDecisionId, decisionId), eq(taskRouteSwitches.status, CONFIRMED_ROUTE_SWITCH_STATUS))).limit(1);
  return rows.length > 0;
}

async function hasPending(database: Database, sessionId: string) {
  const rows = await database.select({ id: taskAcceptanceCriteria.id }).from(taskAcceptanceCriteria).where(and(eq(taskAcceptanceCriteria.sessionId, sessionId), eq(taskAcceptanceCriteria.status, PENDING_CRITERIA_STATUS))).limit(1);
  return rows.length > 0;
}

export async function readCriteriaProposalContext(database: Database, sessionId: string): Promise<CriteriaProposalContext | null> {
  const [row] = await database.select({ session: taskTerminalSessions, currentDecisionId: tasks.planningDecisionId }).from(taskTerminalSessions).innerJoin(tasks, eq(tasks.id, taskTerminalSessions.taskId)).where(eq(taskTerminalSessions.id, sessionId)).limit(1);
  if (!row) return null;
  const decisionId = row.currentDecisionId;
  const [confirmed, approved, pending] = await Promise.all([decisionId ? switchConfirmedInSession(database, sessionId, decisionId) : false, decisionId ? findApprovedForDecision(database, decisionId) : null, hasPending(database, sessionId)]);
  const { session } = row;
  return { session: { id: session.id, taskId: session.taskId, projectId: session.projectId, purpose: session.purpose as SessionPurposeKind, route: session.route as PlanningRoute, status: session.status as TerminalSessionStatus }, currentDecisionId: decisionId, switchConfirmedInSession: confirmed, approvedPath: approved?.path ?? null, hasPendingProposal: pending };
}

export async function capturedCriteriaVersion(database: Database, taskId: string, path: string): Promise<CapturedCriteria | null> {
  const [row] = await database.select({ artifactId: taskArtifacts.id, version: taskArtifacts.latestVersion }).from(taskArtifacts).where(and(eq(taskArtifacts.taskId, taskId), eq(taskArtifacts.relativePath, path), isNull(taskArtifacts.lastFailure), gt(taskArtifacts.latestVersion, NO_VERSION))).orderBy(desc(taskArtifacts.latestVersion)).limit(1);
  return row ?? null;
}

export async function insertPendingCriteria(database: Database, input: InsertPendingCriteriaInput): Promise<{ created: boolean; record: CriteriaRecord }> {
  const [inserted] = await database.insert(taskAcceptanceCriteria).values({ ...input, status: PENDING_CRITERIA_STATUS }).onConflictDoNothing().returning({ id: taskAcceptanceCriteria.id });
  if (inserted) return { created: true, record: await findCriteria(database, eq(taskAcceptanceCriteria.id, inserted.id)) as CriteriaRecord };
  const existing = await findCriteria(database, and(eq(taskAcceptanceCriteria.sessionId, input.sessionId), eq(taskAcceptanceCriteria.status, PENDING_CRITERIA_STATUS)));
  if (!existing) throw new Error("Pending criteria disappeared after a conflict");
  return { created: false, record: existing };
}
