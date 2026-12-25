import type { ComprehensionClaim, ComprehensionWorkerDao, IllustrationSettlement, StoredKnowledge, TextSettlement } from "../../../../application/database/dao/comprehensionWorkerDao";
import { COMPREHENSION_LEASE_MS, COMPREHENSION_MAX_ATTEMPTS } from "../../../../application/comprehension/comprehensionWorkerRules";
import type { Database } from "../../client";
import { comprehensionRequests } from "../../schema/comprehension";
import type { ComprehensionFailure } from "../../../../application/comprehension/comprehensionErrors";
import type { RequestStage } from "../../../../application/comprehension/comprehensionViews";
import { claimComprehension, sweepComprehension } from "./comprehensionClaim";
import { activeClaim } from "./comprehensionClaimGuard";
import { failComposition } from "./comprehensionStageSettlement";
import { completeIllustration, completeText } from "./comprehensionSettlement";

export class DrizzleComprehensionWorkerDao implements ComprehensionWorkerDao {
  constructor(private readonly database: Database, private readonly now = () => new Date()) {}

  claim(input: { hostId: string; kind: ComprehensionClaim["kind"] }) { return claimComprehension(this.database, input, this.now()); }

  heartbeat(claim: ComprehensionClaim) {
    return this.updateClaim(claim, { leaseUntil: new Date(this.now().getTime() + COMPREHENSION_LEASE_MS) });
  }

  beginStage(claim: ComprehensionClaim, stage: RequestStage) { return this.updateClaim(claim, { stage }); }

  saveKnowledge(claim: ComprehensionClaim, knowledge: StoredKnowledge) { return this.updateClaim(claim, { knowledge, stage: "composing" }); }

  failComposition(claim: ComprehensionClaim, reason: ComprehensionFailure, partial: StoredKnowledge) { return failComposition(this.database, claim, { reason, partial, now: this.now() }); }

  fail(claim: ComprehensionClaim, reason: ComprehensionFailure) {
    return this.updateClaim(claim, { state: "failed", reason, finishedAt: this.now(), leaseUntil: null });
  }

  requeue(claim: ComprehensionClaim) {
    const retry = claim.attempts < COMPREHENSION_MAX_ATTEMPTS;
    return this.updateClaim(claim, retry ? { state: "queued", leaseUntil: null } : { state: "failed", reason: "interrupted", finishedAt: this.now(), leaseUntil: null });
  }

  discard(claim: ComprehensionClaim) {
    return this.updateClaim(claim, { state: "cancelled", finishedAt: this.now(), leaseUntil: null });
  }

  completeText(claim: ComprehensionClaim, result: TextSettlement) { return completeText(this.database, claim, result, this.now()); }
  completeIllustration(claim: ComprehensionClaim, result: IllustrationSettlement) { return completeIllustration(this.database, claim, result, this.now()); }

  sweep() { return sweepComprehension(this.database, this.now()); }

  private async updateClaim(claim: ComprehensionClaim, values: Partial<typeof comprehensionRequests.$inferInsert>) {
    const [updated] = await this.database.update(comprehensionRequests).set(values).where(activeClaim(claim, this.now())).returning({ id: comprehensionRequests.id });
    return Boolean(updated);
  }
}
