"use client";

import { useCriteriaDecision } from "../hooks/useCriteriaDecision";
import { useRouteSwitchDecision } from "../hooks/useRouteSwitchDecision";
import { useSessionActions } from "../hooks/useSessionActions";
import { useSessionTimeline } from "../hooks/useSessionTimeline";
import type { ExecutionSession } from "../executionContract";
import type { SessionScope, TimelineEntry } from "../sessionContract";
import { conversationLabelFor, NO_ENTRIES_NOTE, READ_ONLY_NOTE, hiddenEntriesNote } from "../sessionCopy";
import { isFinalStatus } from "../sessionTimelineModel";
import { AgentWorkingNotice } from "./AgentWorkingNotice";
import { ConversationScroll } from "./ConversationScroll";
import { SessionConnectionStatus } from "./SessionConnectionStatus";
import { SessionComposer } from "./SessionComposer";
import { SessionControls } from "./SessionControls";
import { SessionEntry } from "./SessionEntry";

type Props = { scope: SessionScope; session: ExecutionSession; reader: boolean };

export function SessionConversation(props: Props) {
  const { projectId, taskId, sessionId } = props.scope;
  return <SessionConversationContent key={`${projectId}:${taskId}:${sessionId}`} {...props} />;
}

function sessionChoiceOf(session: ExecutionSession) {
  return session.model && session.effort ? { agent: session.agent, model: session.model, effort: session.effort } : null;
}

function hasPendingSwitch(entries: TimelineEntry[]) {
  return entries.some((entry) => entry.type === "route_switch" && entry.proposal.state === "pending");
}

const RUNNING_STATUS = "running";

function SessionConversationContent({ scope, session, reader }: Props) {
  const timeline = useSessionTimeline(scope);
  const actions = useSessionActions(scope);
  const criteria = useCriteriaDecision(scope, timeline.retry);
  const status = timeline.status ?? session.status;
  const final = isFinalStatus(status);
  const canControl = timeline.loaded ? timeline.canControl && !final : false;
  const sessionChoice = sessionChoiceOf(session);
  const routeSwitch = useRouteSwitchDecision({ scope, onSettled: timeline.retry, sessionChoice, needsCatalog: canControl && sessionChoice !== null && hasPendingSwitch(timeline.entries) });
  const hasPendingRequest = timeline.entries.some((entry) => (entry.type === "question" || entry.type === "permission") && entry.status === "pending");
  return (
    <div className="space-y-4">
      <SessionConnectionStatus session={{ ...session, status }} reader={timeline.loaded ? !timeline.canControl : reader} timeline={timeline} />
      {timeline.hiddenEntries > 0 && <p className="text-xs text-ink-3">{hiddenEntriesNote(timeline.hiddenEntries)}</p>}
      <ConversationScroll entryCount={timeline.entries.length} label={conversationLabelFor(session.agent)}>
        {timeline.entries.map((entry) => <li key={entry.id}><SessionEntry entry={entry} agent={session.agent} canAnswer={canControl} actions={actions} routeSwitch={routeSwitch} criteria={criteria} /></li>)}
      </ConversationScroll>
      {timeline.loaded && !timeline.failed && status === RUNNING_STATUS && <AgentWorkingNotice agent={session.agent} />}
      {timeline.loaded && !timeline.failed && timeline.entries.length === 0 && <p className="text-sm text-ink-3">{NO_ENTRIES_NOTE}</p>}
      {timeline.loaded && !final && !timeline.canControl && <p role="note" className="text-sm text-ink-2">{READ_ONLY_NOTE}</p>}
      {canControl && <SessionComposer agent={session.agent} busy={actions.busy} onSend={actions.send} controls={<SessionControls status={status} hasPendingRequest={hasPendingRequest} busy={actions.busy} onInterrupt={actions.interrupt} onEnd={actions.end} />} />}
    </div>
  );
}
