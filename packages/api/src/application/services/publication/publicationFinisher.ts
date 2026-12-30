import type { PublicationDao, PublicationRecord } from "../../database/dao/publicationDao";
import type { SessionControlDao } from "../../terminal/sessionInteractionPorts";
import type { PublicationReportFiles } from "../../publication/publicationReportFiles";
import type { PublicationLog } from "./publicationLog";
import type { PublicationOutcome } from "./publicationReport";
import type { WorkNotificationRecorder } from "../notifications/workNotificationRecorder";
import { recordPublicationOutcome } from "./publicationNotification";
import type { PublicationWorktreeCleanup } from "./publicationWorktreeCleanup";
import type { PublicationOpenedCheck } from "./publicationOpenedCheck";
import type { BaseBackupCleanup } from "../worktrees/baseBackupCleanup";

export type PublicationFinisherDeps = { publications: Pick<PublicationDao, "finish">; controls: Pick<SessionControlDao, "requestEnd">; files: PublicationReportFiles; log: Pick<PublicationLog, "finished">; notifications?: WorkNotificationRecorder; worktreeCleanup?: Pick<PublicationWorktreeCleanup, "afterOpened">; openedCheck?: Pick<PublicationOpenedCheck, "check">; backups?: Pick<BaseBackupCleanup, "forWork"> };

const OPENED_STATE = "opened";

export class PublicationFinisher {
  constructor(private readonly deps: PublicationFinisherDeps) {}

  async finish(record: PublicationRecord, folder: string, outcome: PublicationOutcome, at: Date) {
    const changed = await this.deps.publications.finish({ id: record.id, revision: record.revision, state: outcome.state, prUrl: outcome.prUrl, reason: outcome.reason, report: outcome.report, at });
    if (!changed) return false;
    await recordPublicationOutcome({ notifications: this.deps.notifications, record, outcome });
    await this.deps.files.remove({ folder, publicationId: record.id });
    if (record.sessionId) await this.deps.controls.requestEnd(record.sessionId, at);
    this.deps.log.finished({ publicationId: record.id, taskId: record.taskId, sessionId: record.sessionId, state: outcome.state, durationMs: Math.max(0, at.getTime() - record.startedAt.getTime()), reason: outcome.category });
    if (outcome.state === OPENED_STATE) await this.afterOpened(record);
    return true;
  }

  private async afterOpened(record: PublicationRecord) {
    await this.deps.openedCheck?.check({ taskId: record.taskId, projectId: record.projectId, publicationId: record.id, baseBranch: record.baseBranch });
    await this.deps.backups?.forWork({ taskId: record.taskId, projectId: record.projectId });
    await this.deps.worktreeCleanup?.afterOpened(record);
  }
}
