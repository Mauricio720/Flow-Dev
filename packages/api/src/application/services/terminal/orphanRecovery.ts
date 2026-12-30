import type { ClaimInput, SessionControlDao, SessionMessageDao } from "../../terminal/sessionInteractionPorts";
import type { RequestCancellation } from "./requestCancellation";
import type { SessionLog } from "./sessionLog";
import { interruptedAtNote } from "./sessionNotes";
import type { TickStep } from "./sessionTickStep";
import type { TerminalSessionDao } from "../../database/dao/terminalSessionDao";
import type { WorkNotificationRecorder } from "../notifications/workNotificationRecorder";
import { isUsageLimitNote } from "./usageLimitNote";

export type OrphanDeps = {
  control: Pick<SessionControlDao, "markOrphans">;
  messages: Pick<SessionMessageDao, "insertSystemMessage" | "latestUsageLimitNote">;
  cancellation: RequestCancellation;
  identity: ClaimInput;
  now: () => Date;
  log: SessionLog;
  sessions?: Pick<TerminalSessionDao, "findById">;
  notifications?: WorkNotificationRecorder;
  restart?: { continueSession(sessionId: string): Promise<boolean> };
};

export class OrphanRecoveryStep implements TickStep {
  readonly name = "orphans";
  private done = false;

  constructor(private readonly deps: OrphanDeps) {}

  async run() {
    if (this.done) return;
    const orphans = await this.deps.control.markOrphans(this.deps.identity);
    for (const sessionId of orphans) await this.interrupt(sessionId);
    this.done = true;
    this.deps.log.info("orphans_marked", { host: this.deps.identity.hostId, count: orphans.length });
  }

  private async interrupt(sessionId: string) {
    const session = await this.deps.sessions?.findById(sessionId);
    const usageNote = await this.deps.messages.latestUsageLimitNote?.(sessionId);
    await this.deps.cancellation.cancelAll(sessionId);
    await this.deps.messages.insertSystemMessage({ sessionId, content: interruptedAtNote(this.deps.now()), occurredAt: this.deps.now() });
    if (!session || session.interruptRequestedAt || session.endRequestedAt) return;
    if (!usageNote && await this.deps.restart?.continueSession(sessionId)) return;
    const limited = Boolean(usageNote && isUsageLimitNote(usageNote.content));
    await this.deps.notifications?.record({ code: limited ? "EV-20" : "EV-21", projectId: session.projectId, taskId: session.taskId, occurrence: session.id, refs: { sessionId: session.id }, ...(limited ? { detail: { kind: "text", text: usageNote!.content } } : {}) });
  }
}
