import type { PermissionEntry, QuestionEntry, TimelineEntry } from "./sessionContract";

export type PendingRequest = QuestionEntry | PermissionEntry;

const PENDING_STATUS = "pending";

export function isPendingRequest(entry: TimelineEntry): entry is PendingRequest {
  return (entry.type === "question" || entry.type === "permission") && entry.status === PENDING_STATUS;
}

export function splitPendingRequests(entries: TimelineEntry[], canAnswer: boolean) {
  if (!canAnswer) return { listed: entries, waiting: [] };
  return { listed: entries.filter((entry) => !isPendingRequest(entry)), waiting: entries.filter(isPendingRequest) };
}
