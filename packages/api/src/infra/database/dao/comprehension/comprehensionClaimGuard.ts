import { and, eq, gt } from "drizzle-orm";
import type { ComprehensionClaim } from "../../../../application/database/dao/comprehensionWorkerDao";
import type { Database } from "../../client";
import { comprehensionOpenings, comprehensionRequests } from "../../schema/comprehension";

export type Tx = Parameters<Parameters<Database["transaction"]>[0]>[0];
export type ReadingTarget = { experienceId: string; projectId: string; sourceType: string; sourceRef: string; requestedBy: string | null };

export function activeClaim(claim: ComprehensionClaim, now: Date) {
  return and(eq(comprehensionRequests.id, claim.requestId), eq(comprehensionRequests.state, "running"), eq(comprehensionRequests.fence, claim.fence), gt(comprehensionRequests.leaseUntil, now));
}

export async function hasActiveClaim(tx: Tx, claim: ComprehensionClaim, now: Date) {
  const [row] = await tx.select({ id: comprehensionRequests.id }).from(comprehensionRequests).where(activeClaim(claim, now)).limit(1).for("update");
  return Boolean(row);
}

export async function recordReadingOpening(tx: Tx, target: ReadingTarget, now: Date) {
  const { requestedBy, projectId, sourceType, sourceRef, experienceId } = target;
  if (!requestedBy) return;
  const key = [comprehensionOpenings.userId, comprehensionOpenings.projectId, comprehensionOpenings.sourceType, comprehensionOpenings.sourceRef];
  await tx.insert(comprehensionOpenings).values({ userId: requestedBy, projectId, sourceType, sourceRef, experienceId }).onConflictDoUpdate({ target: key, set: { experienceId, openedAt: now } });
}
