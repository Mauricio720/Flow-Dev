import { and, eq, gt, sql } from "drizzle-orm";
import type { DecideCriteriaInput, DecideCriteriaOutcome, CriteriaRecord } from "../../../../application/database/dao/criteriaDao";
import { PENDING_CRITERIA_STATUS } from "../../../../application/terminal/acceptanceCriteria";
import type { Database } from "../../client";
import { taskAcceptanceCriteria, taskArtifactVersions } from "../../schema";
import { DrizzleSessionMessageDao } from "./drizzleSessionMessageDao";
import { findCriteria } from "./criteriaReads";

const UNIQUE_VIOLATION_CODE = "23505";
const SINGLE_APPROVAL_CONSTRAINT = "task_acceptance_criteria_decision_approved_unique";
type DriverError = { code?: string; constraint_name?: string };

function decidedStatus(decision: DecideCriteriaInput["decision"]) {
  return decision === "approve" ? "approved" : "adjust_requested";
}

function isSecondApproval(error: unknown) {
  const candidate = error as ({ cause?: DriverError } & DriverError) | null | undefined;
  const driverError = candidate?.cause ?? candidate;
  return driverError?.code === UNIQUE_VIOLATION_CODE && driverError.constraint_name === SINGLE_APPROVAL_CONSTRAINT;
}

async function hasNewerSessionCapture(database: Database, record: CriteriaRecord) {
  const rows = await database.select({ id: taskArtifactVersions.id }).from(taskArtifactVersions).where(and(eq(taskArtifactVersions.artifactId, record.artifactId), eq(taskArtifactVersions.sessionId, record.sessionId), gt(taskArtifactVersions.version, record.artifactVersion))).limit(1);
  return rows.length > 0;
}

const newerCaptureInSession = sql`exists (select 1 from ${taskArtifactVersions} where ${taskArtifactVersions.artifactId} = ${taskAcceptanceCriteria.artifactId} and ${taskArtifactVersions.sessionId} = ${taskAcceptanceCriteria.sessionId} and ${taskArtifactVersions.version} > ${taskAcceptanceCriteria.artifactVersion})`;

async function updatePending(database: Database, input: DecideCriteriaInput) {
  const filter = and(eq(taskAcceptanceCriteria.id, input.criteriaId), eq(taskAcceptanceCriteria.sessionId, input.sessionId), eq(taskAcceptanceCriteria.status, PENDING_CRITERIA_STATUS), eq(taskAcceptanceCriteria.artifactVersion, input.artifactVersion), sql`not ${newerCaptureInSession}`);
  const [row] = await database.update(taskAcceptanceCriteria).set({ status: decidedStatus(input.decision), adjustment: input.adjustment, decidedByUserId: input.actorId, decidedAt: input.decidedAt, decisionRequestKey: input.requestKey }).where(filter).returning({ id: taskAcceptanceCriteria.id });
  return row ?? null;
}

async function existingOutcome(database: Database, input: DecideCriteriaInput): Promise<DecideCriteriaOutcome> {
  const record = await findCriteria(database, eq(taskAcceptanceCriteria.id, input.criteriaId));
  if (!record || record.sessionId !== input.sessionId) return { outcome: "not_found", record: null };
  if (record.decisionRequestKey === input.requestKey) return { outcome: "replayed", record };
  if (record.status !== PENDING_CRITERIA_STATUS) return { outcome: "already_decided", record };
  const stale = record.artifactVersion !== input.artifactVersion || await hasNewerSessionCapture(database, record);
  return { outcome: stale ? "stale_version" : "already_decided", record };
}

async function decideInTransaction(database: Database, input: DecideCriteriaInput): Promise<DecideCriteriaOutcome> {
  if (!await updatePending(database, input)) return existingOutcome(database, input);
  const inserted = await new DrizzleSessionMessageDao(database).insertUserMessage({ sessionId: input.sessionId, content: input.message, requestKey: input.requestKey });
  if (!inserted.created) throw new Error("criteria_message_conflict");
  return { outcome: "decided", record: await findCriteria(database, eq(taskAcceptanceCriteria.id, input.criteriaId)) };
}

export async function decideCriteria(database: Database, input: DecideCriteriaInput): Promise<DecideCriteriaOutcome> {
  try {
    return await database.transaction((tx) => decideInTransaction(tx as unknown as Database, input));
  } catch (error) {
    if (!isSecondApproval(error)) throw error;
    const existing = await existingOutcome(database, input);
    return existing.outcome === "replayed" ? existing : { outcome: "already_decided", record: existing.record };
  }
}
