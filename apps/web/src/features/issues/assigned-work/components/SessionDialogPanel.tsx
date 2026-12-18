"use client";

import type { ExecutionSession } from "../executionContract";
import type { TaskScope } from "../sessionContract";
import { agentChoiceLabel } from "../agentChoiceCopy";
import { switchChoiceChange } from "../routeSwitchCopy";
import { TERMINAL_SESSION_LABEL } from "../sessionCopy";
import { historyAccountText, sessionAccountText } from "../workAccountsCopy";
import { sessionPurposeTitle } from "../sessionDialogCopy";
import { ExecutionEventList } from "./ExecutionEventList";
import { ExecutionStatus } from "./ExecutionStatus";
import { PlanRunPauseNotice } from "./PlanRunPauseNotice";
import { SessionAttachmentList } from "./SessionAttachmentList";
import { SessionConversation } from "./SessionConversation";
import { SessionTokenUsage } from "./SessionTokenUsage";

type Props = { scope: TaskScope; session: ExecutionSession; reader: boolean };

const PLAN_ITEM_PURPOSE = "plan_item";
export const FLOW_DEV_RUNTIME = "flow_dev";

function TerminalRuntimeBody({ session, reader }: { session: ExecutionSession; reader: boolean }) {
  return (
    <>
      <p className="text-xs text-ink-3">{TERMINAL_SESSION_LABEL}</p>
      <ExecutionStatus session={session} reader={reader} />
      <ExecutionEventList session={session} reader={reader} />
    </>
  );
}

function SessionHeading({ scope, session }: Omit<Props, "reader">) {
  const choiceChange = switchChoiceChange(session.switchChoice);
  const choice = session.model && session.effort ? agentChoiceLabel({ agent: session.agent, model: session.model, effort: session.effort }) : null;
  const history = [`${session.userName} · ${sessionPurposeTitle(session)}`, choiceChange ?? choice].filter((part): part is string => Boolean(part)).join(" · ");
  return (
    <>
      <p className="text-sm text-ink-2 [overflow-wrap:anywhere]">{history}</p>
      <p className="text-xs text-ink-3">{sessionAccountText(historyAccountText(session.account))}</p>
      <SessionTokenUsage session={session} />
      {session.purpose === PLAN_ITEM_PURPOSE ? <PlanRunPauseNotice scope={scope} sessionId={session.id} /> : null}
    </>
  );
}

export function SessionDialogPanel({ scope, session, reader }: Props) {
  if (session.runtime !== FLOW_DEV_RUNTIME) {
    return (
      <div className="space-y-4">
        <SessionHeading scope={scope} session={session} />
        <TerminalRuntimeBody session={session} reader={reader} />
        <SessionAttachmentList attachments={session.attachments} />
      </div>
    );
  }
  return (
    <div className="flex h-full flex-col gap-4">
      <SessionHeading scope={scope} session={session} />
      <SessionAttachmentList attachments={session.attachments} />
      <SessionConversation scope={{ ...scope, sessionId: session.id }} session={session} reader={reader} />
    </div>
  );
}
