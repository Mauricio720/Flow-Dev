"use client";

import type { TerminalSessionStatus } from "../executionContract";
import type { SessionActions } from "../hooks/useSessionActions";
import type { PendingRequest } from "../pendingRequestModel";
import { PENDING_REQUEST_LABEL, moreRequestsNote } from "../sessionWorkspaceCopy";
import { PermissionRequestCard } from "./PermissionRequestCard";
import { QuestionRequestCard } from "./QuestionRequestCard";
import { SessionComposer } from "./SessionComposer";
import { SessionControls } from "./SessionControls";

type Props = { agent: string; status: TerminalSessionStatus; waiting: PendingRequest[]; actions: SessionActions };

function RequestCard({ entry, agent, actions }: Pick<Props, "agent" | "actions"> & { entry: PendingRequest }) {
  if (entry.type === "question") return <QuestionRequestCard entry={entry} agent={agent} canAnswer busy={actions.busy} onAnswer={actions.answer} />;
  return <PermissionRequestCard entry={entry} agent={agent} canAnswer busy={actions.busy} onDecide={actions.decide} />;
}

export function SessionDock({ agent, status, waiting, actions }: Props) {
  const current = waiting[0] ?? null;
  const others = waiting.length - 1;
  const controls = <SessionControls status={status} hasPendingRequest={current !== null} busy={actions.busy} onInterrupt={actions.interrupt} onEnd={actions.end} />;
  return (
    <div className="flex min-h-0 flex-col gap-2">
      <div role="group" aria-label={PENDING_REQUEST_LABEL} aria-live="polite" className="flex min-h-0 flex-col gap-2 empty:hidden">
        {current && <RequestCard key={current.id} entry={current} agent={agent} actions={actions} />}
        {others > 0 && <p className="shrink-0 text-xs text-ink-2">{moreRequestsNote(others)}</p>}
      </div>
      <SessionComposer agent={agent} busy={actions.busy} compact={current !== null} onSend={actions.send} controls={controls} />
    </div>
  );
}
