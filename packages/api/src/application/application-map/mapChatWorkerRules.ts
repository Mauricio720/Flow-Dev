export const MAP_CHAT_LEASE_MS = 60_000;
export const MAP_CHAT_MAX_ATTEMPTS = 2;

export function nextMapLease(now: Date) {
  return new Date(now.getTime() + MAP_CHAT_LEASE_MS);
}

export function nextMapAttempt(attempts: number) {
  return attempts + 1;
}
