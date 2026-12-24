import type { TerminalSessionRecord } from "../../database/dao/terminalSessionDao";
import type { SessionMessageDao } from "../../terminal/sessionInteractionPorts";
import type { WorkNotificationRecorder } from "../notifications/workNotificationRecorder";
import type { RequestCancellation } from "../terminal/requestCancellation";
import { SWITCH_OLD_NOTE, SWITCH_SUCCESSOR_NOTE, switchNoticeDetail } from "./accountSwitchCopy";

export type SwitchedOutcome = { successorId: string; fromLabel: string; toLabel: string };
type Deps = { messages: Pick<SessionMessageDao, "insertSystemMessage">; cancellation: Pick<RequestCancellation, "cancelAll">; notifications?: WorkNotificationRecorder; now: () => Date };

export class AccountSwitchEffects {
  constructor(private readonly deps: Deps) {}

  async apply(session: TerminalSessionRecord, outcome: SwitchedOutcome) {
    const at = this.deps.now();
    await this.deps.cancellation.cancelAll(session.id);
    await this.deps.messages.insertSystemMessage({ sessionId: session.id, content: SWITCH_OLD_NOTE, occurredAt: at });
    await this.deps.messages.insertSystemMessage({ sessionId: outcome.successorId, content: SWITCH_SUCCESSOR_NOTE, occurredAt: at });
    await this.deps.notifications?.record({ code: "EV-28", projectId: session.projectId, taskId: session.taskId, occurrence: outcome.successorId, refs: { sessionId: outcome.successorId }, detail: { kind: "text", text: switchNoticeDetail(outcome) } });
  }
}
