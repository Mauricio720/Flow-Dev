import type { ApprovedPlanning, TerminalSessionDao, TerminalSessionRecord } from "../../database/dao/terminalSessionDao";
import type { SessionContextBuilder } from "../../terminal/sessionContext";
import { LAUNCH_FAILED_KIND } from "./terminalErrorCatalog";
import type { TerminalLog } from "./terminalLaunchLog";
import { appendAttachmentsSection, appendDataFileSection } from "./terminalPromptBuilder";
import type { SessionDataFile } from "../../terminal/sessionDataFile";
import type { AttachmentPlan, SessionAttachmentDelivery } from "./sessionAttachmentDelivery";
import type { SessionMapContext } from "../map-context/sessionMapContext";
import { appendMapContextSection } from "../map-context/mapContextPrompt";

export type PrepareStepDeps = { sessions: TerminalSessionDao; context: SessionContextBuilder; delivery: SessionAttachmentDelivery; mapContext: SessionMapContext; log: TerminalLog };

export type SessionRequest = { prompt: string; dataFile?: SessionDataFile };

export function promptSource(planning: ApprovedPlanning) {
  return { route: planning.route, switchedFrom: planning.switchedFrom, issueNumber: planning.issue.number, title: planning.issue.title, url: planning.issue.url, body: planning.issue.body, complexity: planning.complexity, reasons: planning.reasons, uncertainties: planning.uncertainties, approvedCriteriaPath: planning.approvedCriteriaPath ?? null };
}

export function openedResult(session: TerminalSessionRecord, unavailableIssueImages = 0) {
  return { sessionId: session.id, unavailableIssueImages };
}

export class SessionPrepareStep {
  constructor(private readonly deps: PrepareStepDeps) {}

  async run(session: TerminalSessionRecord, request: SessionRequest, plan: AttachmentPlan) {
    try {
      const paths = await this.deps.context.prepare(session.id);
      const delivered = await this.deps.delivery.deliver(plan, { userId: session.userId, taskId: session.taskId, attachmentsDir: paths.attachmentsDir });
      const mapContextPath = await this.deps.mapContext.deliver(session, paths.attachmentsDir);
      const withAttachments = appendAttachmentsSection(await this.withDataFile(request, paths.attachmentsDir), delivered);
      await this.deps.context.writePrompt(session.id, mapContextPath ? appendMapContextSection(withAttachments, mapContextPath) : withAttachments);
      await this.deps.mapContext.record(session);
      await this.deps.sessions.markPrepared(session.id, new Date());
    } catch (error) {
      await this.fail(session, error);
    }
    await this.deps.delivery.finish(plan, session.userId).catch(() => undefined);
  }

  private async withDataFile({ prompt, dataFile }: SessionRequest, attachmentsDir: string) {
    if (!dataFile) return prompt;
    const path = await this.deps.delivery.writeDataFile(attachmentsDir, dataFile);
    return appendDataFileSection(prompt, dataFile.instruction, path);
  }

  private async fail(session: TerminalSessionRecord, error: unknown): Promise<never> {
    const reason = error instanceof Error ? error.message : "unknown";
    await this.deps.context.discard(session.id).catch(() => undefined);
    await this.deps.sessions.markLaunchFailed(session.id, reason);
    this.deps.log.launchFailed({ sessionId: session.id, taskId: session.taskId, reason, kind: LAUNCH_FAILED_KIND });
    throw error;
  }
}
