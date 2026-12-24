import { and, eq, gt } from "drizzle-orm";
import type { ComprehensionClaim, ComprehensionWorkerDao, IllustrationSettlement, TextSettlement } from "../../../../application/database/dao/comprehensionWorkerDao";
import { COMPREHENSION_LEASE_MS, COMPREHENSION_MAX_ATTEMPTS } from "../../../../application/comprehension/comprehensionWorkerRules";
import type { Database } from "../../client";
import { comprehensionRequests } from "../../schema/comprehension";
import { claimComprehension, sweepComprehension } from "./comprehensionClaim";
import { completeIllustration, completeText } from "./comprehensionSettlement";

export class DrizzleComprehensionWorkerDao implements ComprehensionWorkerDao {
  constructor(private readonly database: Database, private readonly now = () => new Date()) {}

  claim(input: { hostId: string; kind: ComprehensionClaim["kind"] }) { return claimComprehension(this.database, input, this.now()); }

  async heartbeat(claim: ComprehensionClaim) {
    const now = this.now();
    const [updated] = await this.database.update(comprehensionRequests).set({ leaseUntil: new Date(now.getTime() + COMPREHENSION_LEASE_MS) }).where(this.activeClaim(claim, now)).returning({ id: comprehensionRequests.id });
    return Boolean(updated);
  }

  async fail(claim: ComprehensionClaim, reason: Parameters<ComprehensionWorkerDao["fail"]>[1]) {
    const [updated] = await this.database.update(comprehensionRequests).set({ state: "failed", reason, finishedAt: this.now(), leaseUntil: null }).where(this.activeClaim(claim, this.now())).returning({ id: comprehensionRequests.id });
    return Boolean(updated);
  }

  async requeue(claim: ComprehensionClaim) {
    const retry = claim.attempts < COMPREHENSION_MAX_ATTEMPTS;
    const [updated] = await this.database.update(comprehensionRequests).set(retry ? { state: "queued", leaseUntil: null } : { state: "failed", reason: "interrupted", finishedAt: this.now(), leaseUntil: null }).where(this.activeClaim(claim, this.now())).returning({ id: comprehensionRequests.id });
    return Boolean(updated);
  }

  async discard(claim: ComprehensionClaim) {
    const [updated] = await this.database.update(comprehensionRequests).set({ state: "cancelled", finishedAt: this.now(), leaseUntil: null }).where(this.activeClaim(claim, this.now())).returning({ id: comprehensionRequests.id });
    return Boolean(updated);
  }

  completeText(claim: ComprehensionClaim, result: TextSettlement) { return completeText(this.database, claim, result, this.now()); }
  completeIllustration(claim: ComprehensionClaim, result: IllustrationSettlement) { return completeIllustration(this.database, claim, result, this.now()); }

  sweep() { return sweepComprehension(this.database, this.now()); }

  private activeClaim(claim: ComprehensionClaim, now: Date) {
    return and(eq(comprehensionRequests.id, claim.requestId), eq(comprehensionRequests.state, "running"), eq(comprehensionRequests.fence, claim.fence), gt(comprehensionRequests.leaseUntil, now));
  }
}
