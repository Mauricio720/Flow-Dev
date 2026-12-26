import { isAutomaticSource } from "./automaticSources";
import type { ComprehensionFailure } from "./comprehensionErrors";

export const COMPREHENSION_LEASE_MS = 60_000;
export const COMPREHENSION_ABANDONED_MS = 600_000;
export const COMPREHENSION_MAX_ATTEMPTS = 2;
const RETRYABLE_FAILURES: ComprehensionFailure[] = ["provider_failed", "interrupted"];

type FailedClaim = { attempts: number; sourceType: string };

export function canRetry(reason: ComprehensionFailure, { attempts, sourceType }: FailedClaim) {
  if (attempts >= COMPREHENSION_MAX_ATTEMPTS) return false;
  return isAutomaticSource(sourceType) || RETRYABLE_FAILURES.includes(reason);
}
