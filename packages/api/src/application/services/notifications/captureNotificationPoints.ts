import type { NotificationCaptureFactsDao } from "../../database/dao/notificationCaptureFactsDao";
import type { ArtifactCaptureTrigger } from "../../terminal/artifactCaptureTrigger";
import type { WorkNotificationRecorder } from "./workNotificationRecorder";

export type CapturedVersion = { path: string; skill: string; version: number };
export type CaptureOutcome = { sessionId: string; trigger: ArtifactCaptureTrigger; created: CapturedVersion[] };
export interface CaptureNotificationPoints { afterCapture(outcome: CaptureOutcome): Promise<void> }
type Dependencies = { recorder: WorkNotificationRecorder; facts: NotificationCaptureFactsDao; log: (event: Record<string, unknown>) => void };

const SPEC_SKILL = "spec-writer";
const TASKS_SKILL = "spec-to-tasks";
const TASKS_MANIFEST_SUFFIX = "_tasks.md";
const STOP_TRIGGER = "stop";
const ROUTE_PURPOSE = "route";

export function createCaptureNotificationPoints({ recorder, facts, log }: Dependencies): CaptureNotificationPoints {
  return { afterCapture: async (outcome) => {
    try {
      const session = await facts.session(outcome.sessionId);
      if (!session) return;
      const scope = { projectId: session.projectId, taskId: session.taskId };
      const version = latestOf(outcome.created, (created) => created.skill === SPEC_SKILL);
      if (version) await recorder.record({ code: "EV-06", ...scope, ...versionOccurrence(outcome.sessionId, version) });
      const manifest = latestOf(outcome.created, (created) => created.skill === TASKS_SKILL && created.path.endsWith(TASKS_MANIFEST_SUFFIX));
      if (manifest) await recorder.record({ code: "EV-07", ...scope, ...versionOccurrence(outcome.sessionId, manifest) });
      if (outcome.trigger === STOP_TRIGGER && session.purpose === ROUTE_PURPOSE && session.directTurnReady) await recorder.record({ code: "EV-09", ...scope, occurrence: outcome.sessionId, refs: { sessionId: outcome.sessionId } });
    } catch {
      log({ event: "notification_record_failed", sessionId: outcome.sessionId });
    }
  } };
}

function latestOf(created: CapturedVersion[], matches: (version: CapturedVersion) => boolean) {
  return created.filter(matches).at(-1) ?? null;
}

function versionOccurrence(sessionId: string, version: CapturedVersion) {
  return { occurrence: `${sessionId}:${version.path}:v${version.version}`, refs: { sessionId, path: version.path, version: version.version } };
}
