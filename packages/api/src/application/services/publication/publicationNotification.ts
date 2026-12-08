import type { WorkNotificationRecorder } from "../notifications/workNotificationRecorder";
import type { PublicationOutcome } from "./publicationReport";

type RecordedPublication = { id: string; taskId: string; projectId: string };

export function recordPublicationOutcome(input: { notifications?: WorkNotificationRecorder; record: RecordedPublication; outcome: Pick<PublicationOutcome, "state" | "prUrl" | "reason"> }) {
  const { notifications, record, outcome } = input;
  const base = { projectId: record.projectId, taskId: record.taskId, occurrence: record.id, refs: { publicationId: record.id } };
  if (outcome.state === "blocked") return notifications?.record({ code: "EV-16", ...base, ...(outcome.reason ? { detail: { kind: "text", text: outcome.reason } } : {}) });
  if (outcome.prUrl) return notifications?.record({ code: "EV-11", ...base, content: { pullRequestUrl: outcome.prUrl } });
}
