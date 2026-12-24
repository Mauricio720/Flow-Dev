import type { ComprehensionFailure } from "./comprehensionErrors";

export const COMPREHENSION_LEASE_MS = 60_000;
export const COMPREHENSION_ABANDONED_MS = 600_000;
export const COMPREHENSION_MAX_ATTEMPTS = 2;
const RETRYABLE_FAILURES: ComprehensionFailure[] = ["provider_failed", "interrupted"];

export function canRetry(reason: ComprehensionFailure, attempts: number) {
  return RETRYABLE_FAILURES.includes(reason) && attempts < COMPREHENSION_MAX_ATTEMPTS;
}
