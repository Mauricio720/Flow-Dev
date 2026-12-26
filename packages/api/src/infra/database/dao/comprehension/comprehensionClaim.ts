import { and, asc, eq, gt, gte, lt, lte, or, sql } from "drizzle-orm";
import type { ComprehensionClaim } from "../../../../application/database/dao/comprehensionWorkerDao";
import { COMPREHENSION_ABANDONED_MS, COMPREHENSION_LEASE_MS, COMPREHENSION_MAX_ATTEMPTS } from "../../../../application/comprehension/comprehensionWorkerRules";
import { comprehensionExperiences, comprehensionRequests } from "../../schema/comprehension";
import { SINGLE_TASK_REF_PREFIX, WORK_DOCUMENT_SOURCE } from "../../../../schemas/workDocument";
import type { Database } from "../../client";
import type { Tx } from "./comprehensionClaimGuard";
import { saveAbandonedReading } from "./comprehensionStageSettlement";
import type { RequestStage } from "../../../../application/comprehension/comprehensionViews";

const singleTasksLast = sql`(${comprehensionRequests.sourceType} = ${WORK_DOCUMENT_SOURCE} and starts_with(${comprehensionRequests.sourceRef}, ${SINGLE_TASK_REF_PREFIX}::text))`;

export async function claimComprehension(database: Database, input: { hostId: string; kind: ComprehensionClaim["kind"] }, now = new Date()): Promise<ComprehensionClaim | null> {
  return database.transaction(async (tx) => {
    await sweepComprehension(tx, now);
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${input.hostId}), hashtext(${input.kind}))`);
    const busy = await tx.select({ id: comprehensionRequests.id }).from(comprehensionRequests).where(and(eq(comprehensionRequests.hostId, input.hostId), eq(comprehensionRequests.kind, input.kind), eq(comprehensionRequests.state, "running"), gt(comprehensionRequests.leaseUntil, now))).limit(1);
    if (busy.length) return null;
    const resumable = or(eq(comprehensionRequests.state, "queued"), and(eq(comprehensionRequests.state, "running"), lte(comprehensionRequests.leaseUntil, now)));
    const [row] = await tx.select({ request: comprehensionRequests, experience: comprehensionExperiences }).from(comprehensionRequests).innerJoin(comprehensionExperiences, eq(comprehensionExperiences.id, comprehensionRequests.experienceId)).where(and(eq(comprehensionRequests.hostId, input.hostId), eq(comprehensionRequests.kind, input.kind), resumable, lt(comprehensionRequests.attempts, COMPREHENSION_MAX_ATTEMPTS))).orderBy(singleTasksLast, asc(comprehensionRequests.createdAt)).limit(1).for("update", { of: [comprehensionRequests], skipLocked: true });
    if (!row) return null;
    return setClaim(tx, row, now);
  });
}

async function setClaim(tx: Tx, row: { request: typeof comprehensionRequests.$inferSelect; experience: typeof comprehensionExperiences.$inferSelect }, now: Date) {
  const attempts = row.request.attempts + 1;
  const fence = row.request.fence + 1;
  const leaseUntil = new Date(now.getTime() + COMPREHENSION_LEASE_MS);
  await tx.update(comprehensionRequests).set({ state: "running", attempts, fence, leaseUntil, startedAt: now }).where(eq(comprehensionRequests.id, row.request.id));
  const sourceFiles = row.experience.sourceFiles as { files: ComprehensionClaim["files"]; unread: ComprehensionClaim["unread"] };
  return { requestId: row.request.id, experienceId: row.experience.id, projectId: row.experience.projectId, profile: row.experience.profile, kind: row.request.kind as ComprehensionClaim["kind"], illustrationKey: row.request.illustrationKey, hostId: row.request.hostId, fence, attempts, files: sourceFiles.files, unread: sourceFiles.unread, requestedBy: row.request.requestedBy, sourceType: row.request.sourceType, sourceRef: row.request.sourceRef, sourceHash: row.experience.sourceHash, stage: row.request.stage as RequestStage | null, knowledge: row.request.knowledge as ComprehensionClaim["knowledge"] };
}

export async function sweepComprehension(database: Database | Tx, now: Date) {
  const abandoned = new Date(now.getTime() - COMPREHENSION_ABANDONED_MS);
  const expired = and(eq(comprehensionRequests.state, "running"), lte(comprehensionRequests.leaseUntil, now));
  const lost = or(lte(comprehensionRequests.leaseUntil, abandoned), gte(comprehensionRequests.attempts, COMPREHENSION_MAX_ATTEMPTS));
  return database.transaction(async (tx) => {
    const rows = await tx.update(comprehensionRequests).set({ state: "failed", reason: "interrupted", finishedAt: now, leaseUntil: null }).where(and(expired, lost)).returning();
    for (const row of rows) await saveAbandonedReading(tx, row, now);
    return rows.length;
  });
}
