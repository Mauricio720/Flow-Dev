export const ACTIVE_POLL_INTERVAL_MS = 15_000;
export const MAX_REFRESH_LIMIT = 50;
export const DEFAULT_PAGE_SIZE = 20;

export function refreshLimit(shown: number) {
  if (shown === 0) return DEFAULT_PAGE_SIZE;
  return Math.min(shown, MAX_REFRESH_LIMIT);
}
