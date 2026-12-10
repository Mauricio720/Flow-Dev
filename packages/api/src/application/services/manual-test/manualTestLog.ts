import type { SessionLog } from "../terminal/sessionLog";
import type { ManualTestGuideRecord, ManualTestGuideState, ManualTestGuideTrigger } from "../../database/dao/manualTestGuideDao";

export class ManualTestLog {
  constructor(private readonly log: SessionLog) {}

  requested(input: { trigger: ManualTestGuideTrigger; guideId: string; taskId: string; queued: boolean }) {
    this.log.info("manual_test.requested", input);
  }

  started(input: { guideId: string; taskId: string; sessionId: string; agent: string }) {
    this.log.info("manual_test.started", input);
  }

  finished(input: { guide: ManualTestGuideRecord; state: ManualTestGuideState; reason: string | null; at: Date }) {
    this.log.info("manual_test.finished", { guideId: input.guide.id, taskId: input.guide.taskId, state: input.state, durationMs: Math.max(0, input.at.getTime() - (input.guide.startedAt ?? input.guide.createdAt).getTime()), reason: input.reason });
  }
}
