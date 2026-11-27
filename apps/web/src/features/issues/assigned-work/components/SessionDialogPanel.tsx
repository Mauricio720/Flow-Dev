"use client";

import type { ExecutionSession } from "../executionContract";
import type { TaskScope } from "../sessionContract";
import { TERMINAL_SESSION_LABEL } from "../sessionCopy";
import { historyAccountText, sessionAccountText } from "../workAccountsCopy";
import { ExecutionEventList } from "./ExecutionEventList";
import { ExecutionStatus } from "./ExecutionStatus";
import { SessionAttachmentList } from "./SessionAttachmentList";
import { SessionConversation } from "./SessionConversation";

type Props = { scope: TaskScope; session: ExecutionSession; reader: boolean };

function TerminalRuntimeBody({ session, reader }: { session: ExecutionSession; reader: boolean }) {
  return (
    <>
      <p className="text-xs text-ink-3">{TERMINAL_SESSION_LABEL}</p>
      <ExecutionStatus session={session} reader={reader} />
      <ExecutionEventList session={session} reader={reader} />
    </>
  );
}

export function SessionDialogPanel({ scope, session, reader }: Props) {
  return (
    <div className="space-y-4">
      <p className="text-xs text-ink-3">{sessionAccountText(historyAccountText(session.account))}</p>
      {session.runtime === "flow_dev" ? <SessionConversation scope={{ ...scope, sessionId: session.id }} session={session} reader={reader} /> : <TerminalRuntimeBody session={session} reader={reader} />}
      <SessionAttachmentList attachments={session.attachments} />
    </div>
  );
}
