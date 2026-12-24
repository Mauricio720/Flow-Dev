import type { ReviewCycleRecord } from "../../database/dao/reviewCycleDao";
import type { WorkNotificationRecorder } from "../notifications/workNotificationRecorder";

const CAVEATS_STATE = "caveats";
const APPROVED_STATE = "approved";
const QA_KIND = "qa";
const REGRESSION_KIND = "regression";

export function recordReviewOutcome(input: { notifications?: WorkNotificationRecorder; cycle: ReviewCycleRecord; state: string; round: number; detail?: string }) {
  const { notifications, cycle, state, round, detail } = input;
  const scope = { projectId: cycle.projectId, taskId: cycle.taskId };
  const notificationDetail = detail ? { kind: "text" as const, text: detail } : undefined;
  if (state === CAVEATS_STATE) return notifications?.record({ code: cycle.kind === REGRESSION_KIND ? "EV-26" : cycle.kind === QA_KIND ? "EV-18" : "EV-05", ...scope, occurrence: `${cycle.id}:${round}`, refs: { cycleId: cycle.id, round }, ...(notificationDetail ? { detail: notificationDetail } : {}) });
  if (state === APPROVED_STATE) return notifications?.record({ code: cycle.kind === REGRESSION_KIND ? "EV-25" : cycle.kind === QA_KIND ? "EV-17" : "EV-10", ...scope, occurrence: `${cycle.id}:${round}`, refs: { cycleId: cycle.id, round }, ...(notificationDetail ? { detail: notificationDetail } : {}) });
}

export function recordReviewFailure(input: { notifications?: WorkNotificationRecorder; cycle: ReviewCycleRecord; detail?: string }) {
  const { notifications, cycle, detail } = input;
  const code = cycle.kind === REGRESSION_KIND ? "EV-27" : cycle.kind === QA_KIND ? "EV-19" : "EV-15";
  return notifications?.record({ code, projectId: cycle.projectId, taskId: cycle.taskId, occurrence: `${cycle.id}:${cycle.round}:${cycle.revision}`, refs: { cycleId: cycle.id, round: cycle.round }, ...(detail ? { detail: { kind: "text", text: detail } } : {}) });
}
