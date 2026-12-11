import type { ManualTestGuideDao, ManualTestGuideRecord } from "../../database/dao/manualTestGuideDao";
import type { ReviewCycleWorkerDao } from "../../database/dao/reviewCycleWorkerDao";
import type { SessionControlDao } from "../../terminal/sessionInteractionPorts";
import type { TickStep } from "../terminal/sessionTickStep";
import type { ManualTestReportFiles } from "../../manual-test/manualTestReportFiles";
import type { ManualTestLog } from "./manualTestLog";
import type { WorkNotificationRecorder } from "../notifications/workNotificationRecorder";
import { manualTestSessionOutcome } from "./manualTestSessionOutcome";

const SESSION_ATTACH_TIMEOUT_MS = 5 * 60 * 1000;
const SESSION_ATTACH_TIMEOUT_MESSAGE = "Não foi possível abrir a sessão de teste manual.";
const GUIDE_READY_EVENT = "EV-22";

type ManualTestGuideStepDeps = {
  guides: Pick<ManualTestGuideDao, "listGeneratingByHost" | "finishReady" | "finishFailed">;
  sessions: Pick<ReviewCycleWorkerDao, "sessionTurn">;
  controls: Pick<SessionControlDao, "requestEnd">;
  files: ManualTestReportFiles;
  log: ManualTestLog;
  launchNext(taskId: string): Promise<unknown>;
  notifications?: WorkNotificationRecorder;
  hostId: string;
  now: () => Date;
};

export class ManualTestGuideStep implements TickStep {
  readonly name = "manual-test-guide";

  constructor(private readonly deps: ManualTestGuideStepDeps) {}

  async run() {
    const guides = await this.deps.guides.listGeneratingByHost(this.deps.hostId);
    for (const guide of guides) await this.process(guide);
  }

  private async process(guide: ManualTestGuideRecord) {
    if (!guide.sessionId) {
      await this.failUnattachedGuide(guide);
      return;
    }
    const turn = await this.deps.sessions.sessionTurn(guide.sessionId);
    if (!turn) return;
    if (turn.status === "asking" || turn.pending) return;
    const report = await this.deps.files.read({ folder: turn.checkoutPath, guideId: guide.id });
    const outcome = manualTestSessionOutcome({ turn, report, startedAt: guide.startedAt ?? guide.createdAt });
    if (!outcome) return;
    const at = this.deps.now();
    const changed = outcome.state === "ready"
      ? await this.deps.guides.finishReady({ id: guide.id, content: outcome.content, prepare: outcome.prepare, revision: guide.revision })
      : await this.deps.guides.finishFailed({ id: guide.id, reason: outcome.reason, revision: guide.revision });
    if (!changed) return;
    await this.complete(guide, turn.checkoutPath, outcome, at);
  }

  private async failUnattachedGuide(guide: ManualTestGuideRecord) {
    const createdAt = guide.startedAt ?? guide.createdAt;
    if (this.deps.now().getTime() - createdAt.getTime() <= SESSION_ATTACH_TIMEOUT_MS) return;
    const changed = await this.deps.guides.finishFailed({ id: guide.id, reason: SESSION_ATTACH_TIMEOUT_MESSAGE, revision: guide.revision });
    if (changed) await this.deps.launchNext(guide.taskId);
  }

  private async complete(guide: ManualTestGuideRecord, folder: string, outcome: NonNullable<ReturnType<typeof manualTestSessionOutcome>>, at: Date) {
    await this.deps.files.remove({ folder, guideId: guide.id });
    if (guide.sessionId) await this.deps.controls.requestEnd(guide.sessionId, at);
    this.deps.log.finished({ guide, state: outcome.state, reason: outcome.reason, at });
    if (outcome.state === "ready") await this.notifyReady(guide);
    await this.deps.launchNext(guide.taskId);
  }

  private async notifyReady(guide: ManualTestGuideRecord) {
    await this.deps.notifications?.record({ code: GUIDE_READY_EVENT, projectId: guide.projectId, taskId: guide.taskId, occurrence: guide.id, refs: { guideId: guide.id } });
  }
}
