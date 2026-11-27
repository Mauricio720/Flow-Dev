import { and, asc, eq, inArray } from "drizzle-orm";
import { taskIssueClaimAttempts, taskIssueClaims } from "../../schema";
import type { Database } from "../../client";
import type { UnresolvedClaim } from "../../../../application/database/dao/issueClaimDao";
import { UNRESOLVED_ATTEMPT_STATES } from "../../../../application/services/assigned-issues/issueClaimRules";
import { mapAttempt, mapClaim } from "./claimRecords";

export async function readUnresolved(database: Database, limit: number): Promise<UnresolvedClaim[]> {
  const rows = await database.select({ claim: taskIssueClaims, attempt: taskIssueClaimAttempts }).from(taskIssueClaimAttempts).innerJoin(taskIssueClaims, eq(taskIssueClaims.sourceId, taskIssueClaimAttempts.sourceId)).where(and(eq(taskIssueClaimAttempts.kind, "claim"), inArray(taskIssueClaimAttempts.state, UNRESOLVED_ATTEMPT_STATES))).orderBy(asc(taskIssueClaimAttempts.createdAt)).limit(limit);
  return rows.map((row) => ({ claim: mapClaim(row.claim), attempt: mapAttempt(row.attempt) }));
}
