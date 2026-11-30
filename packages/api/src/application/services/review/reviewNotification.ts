import type { ReviewCycleRecord } from "../../database/dao/reviewCycleDao";
import type { WorkNotificationRecorder } from "../notifications/workNotificationRecorder";

const CAVEATS_STATE = "caveats";
const APPROVED_STATE = "approved";

export function recordReviewOutcome(input: { notifications?: WorkNotificationRecorder; cycle: ReviewCycleRecord; state: string; round: number }) {
  const { notifications, cycle, state, round } = input;
  const scope = { projectId: cycle.projectId, taskId: cycle.taskId };
  if (state === CAVEATS_STATE) return notifications?.record({ code: "EV-05", ...scope, occurrence: `${cycle.id}:${round}`, refs: { cycleId: cycle.id, round } });
  if (state === APPROVED_STATE) return notifications?.record({ code: "EV-10", ...scope, occurrence: `${cycle.id}:${round}`, refs: { cycleId: cycle.id, round } });
}

export function recordReviewFailure(input: { notifications?: WorkNotificationRecorder; cycle: ReviewCycleRecord }) {
  const { notifications, cycle } = input;
  return notifications?.record({ code: "EV-15", projectId: cycle.projectId, taskId: cycle.taskId, occurrence: `${cycle.id}:${cycle.round}:${cycle.revision}`, refs: { cycleId: cycle.id, round: cycle.round } });
}
