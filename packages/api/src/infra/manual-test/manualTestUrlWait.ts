const POLL_INTERVAL_MS = 2_000;
const MAX_WAIT_MS = 180_000;
const REQUEST_TIMEOUT_MS = 2_000;

export async function waitForManualTestUrl(input: { url: string; fetchUrl: (url: string, signal: AbortSignal) => Promise<unknown>; wait: (ms: number) => Promise<void>; now: () => number }) {
  const deadline = input.now() + MAX_WAIT_MS;
  while (input.now() < deadline) {
    const attemptStartedAt = input.now();
    const remaining = deadline - attemptStartedAt;
    if (await responds(input.url, input.fetchUrl, Math.min(REQUEST_TIMEOUT_MS, remaining)) && input.now() <= deadline) return true;
    const remainingAfterAttempt = deadline - input.now();
    if (remainingAfterAttempt <= 0) return false;
    const attemptDuration = input.now() - attemptStartedAt;
    const untilNextPoll = Math.max(0, POLL_INTERVAL_MS - attemptDuration);
    await input.wait(Math.min(untilNextPoll, remainingAfterAttempt));
  }
  return false;
}

async function responds(url: string, fetchUrl: (url: string, signal: AbortSignal) => Promise<unknown>, timeoutMs: number) {
  try {
    await fetchUrl(url, AbortSignal.timeout(timeoutMs));
    return true;
  } catch {
    return false;
  }
}
