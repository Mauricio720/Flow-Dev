import { ComprehensionRunError } from "../application/comprehension/comprehensionGateways";
import { canRetry } from "../application/comprehension/comprehensionWorkerRules";
import type { ComprehensionClaim, ComprehensionWorkerDao } from "../application/database/dao/comprehensionWorkerDao";
import { countBy } from "./comprehensionStageFacts";
import { logComprehensionRequest, type ComprehensionFacts, type ComprehensionResult } from "./comprehensionWorkerEvents";
import { holdComprehensionLease, type LeaseOptions } from "./comprehensionWorkerLease";

export type ClaimRunDeps = { claims: ComprehensionWorkerDao; log?: typeof logComprehensionRequest; heartbeatMs?: number };
export type ClaimWork = (signal: AbortSignal, facts: ComprehensionFacts) => Promise<ComprehensionResult>;
export type ClaimRun = { claim: ComprehensionClaim; shutdown?: AbortSignal; work: ClaimWork };

export async function runComprehensionClaim(deps: ClaimRunDeps, { claim, shutdown, work }: ClaimRun) {
  const startedAt = Date.now();
  const options: LeaseOptions = { shutdown, heartbeatMs: deps.heartbeatMs };
  const lease = holdComprehensionLease(deps.claims, claim, options);
  const facts: ComprehensionFacts = {};
  const log = deps.log ?? logComprehensionRequest;
  try {
    const result = await work(lease.signal, facts);
    log(claim, { ...facts, result, durationMs: Date.now() - startedAt });
  } catch (error) {
    if (error instanceof ComprehensionRunError) recordFailureFacts(facts, error);
    const failure = lease.signal.aborted ? { result: "interrupted" as const } : await settleFailure(deps.claims, claim, error);
    log(claim, { ...facts, ...failure, durationMs: Date.now() - startedAt });
  } finally {
    lease.release();
  }
}

function recordFailureFacts(facts: ComprehensionFacts, { details }: ComprehensionRunError) {
  if (!details) return;
  const { units = facts.units, discarded = facts.discarded, discardedReasons = [] } = details;
  Object.assign(facts, { units, discarded, discardedModules: countBy(discardedReasons) });
}

async function settleFailure(claims: ComprehensionWorkerDao, claim: ComprehensionClaim, error: unknown) {
  const known = error instanceof ComprehensionRunError && error.reason !== "cancelled" ? error.reason : null;
  const reason = known ?? "provider_failed";
  const errorName = known ? undefined : error instanceof Error ? error.name : typeof error;
  if (canRetry(reason, claim.attempts)) {
    await claims.requeue(claim);
    return { result: "requeued" as const, reason, errorName };
  }
  if (claim.knowledge) await claims.failComposition(claim, reason, claim.knowledge);
  else await claims.fail(claim, reason);
  return { result: "failed" as const, reason, errorName };
}
