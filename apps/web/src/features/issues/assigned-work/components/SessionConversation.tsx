"use client";

import { useEffect, type ReactNode } from "react";
import { useConversationFollow } from "../hooks/useConversationFollow";
import { useCriteriaDecision } from "../hooks/useCriteriaDecision";
import { useRouteSwitchDecision } from "../hooks/useRouteSwitchDecision";
import { useSessionActions } from "../hooks/useSessionActions";
import { useSessionTimeline } from "../hooks/useSessionTimeline";
import { useSilentOwnerHint } from "../hooks/useWorkTransfer";
import type { ExecutionSession } from "../executionContract";
import type { SessionScope, TimelineEntry } from "../sessionContract";
import { conversationLabelFor, NO_ENTRIES_NOTE, READ_ONLY_NOTE, hiddenEntriesNote } from "../sessionCopy";
import { isPendingRequest, splitPendingRequests } from "../pendingRequestModel";
import { isFinalStatus } from "../sessionTimelineModel";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { AgentWorkingNotice } from "./AgentWorkingNotice";
import { ConversationScroll } from "./ConversationScroll";
import { ConversationSkeleton } from "./ConversationSkeleton";
import { SessionConnectionStatus } from "./SessionConnectionStatus";
import { SessionControls } from "./SessionControls";
import { SessionDock } from "./SessionDock";
import { ExecutionReviewSection } from "./ExecutionReviewSection";
import { SessionEntry } from "./SessionEntry";

type Props = { scope: SessionScope; session: ExecutionSession; reader: boolean; intro?: ReactNode; onAwaitingChange?: (awaiting: boolean) => void };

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

function confirmedSwitchKey(entries: TimelineEntry[]) {
  return entries.flatMap((entry) => (entry.type === "route_switch" && entry.proposal.state === "confirmed" ? [entry.proposal.id] : [])).join(",");
}

const RUNNING_STATUS = "running";
const ROUTE_PURPOSE = "route";

function SessionConversationContent({ scope, session, reader, intro = null, onAwaitingChange }: Props) {
  const timeline = useSessionTimeline(scope);
  const { endRef, followRequest, actions } = useConversationFollow(useSessionActions(scope), timeline.loaded);
  const criteria = useCriteriaDecision(scope, timeline.retry);
  const silentOwnerHint = useSilentOwnerHint(scope);
  const status = timeline.status ?? session.status;
  const final = isFinalStatus(status);
  const canControl = timeline.loaded && timeline.control === "full" && !final;
  const canStop = timeline.loaded && timeline.control !== "none" && !final;
  const sessionChoice = sessionChoiceOf(session);
  const routeSwitch = useRouteSwitchDecision({ scope, onSettled: timeline.retry, sessionChoice, needsCatalog: canControl && sessionChoice !== null && hasPendingSwitch(timeline.entries) });
  const { listed, waiting } = splitPendingRequests(timeline.entries, canControl);
  const hasPendingRequest = timeline.entries.some(isPendingRequest);
  const awaiting = waiting.length > 0;
  useEffect(() => {
    onAwaitingChange?.(awaiting);
    return () => onAwaitingChange?.(false);
  }, [onAwaitingChange, awaiting]);
  const settled = timeline.loaded && !timeline.failed;
  const loading = !timeline.loaded && !timeline.failed;
  return (
    <div className="@container flex min-h-96 flex-1 flex-col">
    <div className={cn("flex min-h-0 flex-1 flex-col gap-3", awaiting && "@4xl:flex-row @4xl:gap-4")}>
      <div className="flex min-h-24 min-w-0 flex-1 basis-0 flex-col gap-3 overflow-y-auto">
        <SessionConnectionStatus session={{ ...session, status }} reader={timeline.loaded ? timeline.control === "none" : reader} timeline={timeline} />
        {timeline.hiddenEntries > 0 && <p className="text-xs text-ink-3">{hiddenEntriesNote(timeline.hiddenEntries)}</p>}
        <ConversationScroll entryCount={timeline.entries.length} followRequest={followRequest} label={conversationLabelFor(session.agent)} header={intro}>
          {loading && <ConversationSkeleton />}
          {listed.map((entry) => <li key={entry.id}><SessionEntry entry={entry} agent={session.agent} canAnswer={canControl} actions={actions} routeSwitch={routeSwitch} criteria={criteria} /></li>)}
        </ConversationScroll>
        <ExecutionReviewSection scope={{ projectId: scope.projectId, taskId: scope.taskId }} sessionId={scope.sessionId} enabled={session.purpose === ROUTE_PURPOSE} refreshKey={confirmedSwitchKey(timeline.entries)} />
        {settled && status === RUNNING_STATUS && <AgentWorkingNotice agent={session.agent} />}
        {settled && timeline.entries.length === 0 && <p className="text-sm text-ink-3">{NO_ENTRIES_NOTE}</p>}
        {timeline.loaded && !final && timeline.control === "none" && <p role="note" className="text-sm text-ink-2">{READ_ONLY_NOTE}</p>}
        <div ref={endRef} aria-hidden className="-mt-3" />
      </div>
      {canStop && !canControl && <div className="flex justify-end"><SessionControls status={status} hasPendingRequest={hasPendingRequest} busy={actions.busy} onInterrupt={actions.interrupt} onEnd={actions.end} readHint={silentOwnerHint} /></div>}
      {loading && !reader && !isFinalStatus(session.status) && <Skeleton className="h-14 shrink-0 rounded-xl" />}
      {canControl && <div className={cn("flex min-h-0 min-w-0 flex-col", awaiting && "@4xl:flex-1 @4xl:basis-0")}><SessionDock agent={session.agent} status={status} waiting={waiting} actions={actions} /></div>}
    </div>
    </div>
  );
}
