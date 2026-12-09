const INBOX_RETENTION_MS = 30 * 24 * 60 * 60 * 1000;

export function inboxCutoff(now: Date) {
  return new Date(now.getTime() - INBOX_RETENTION_MS);
}
