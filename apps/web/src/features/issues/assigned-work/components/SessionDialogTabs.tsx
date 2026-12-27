"use client";

import type { KeyboardEvent } from "react";
import { formatMoment } from "@/lib/tasks/formatMoment";
import { cn } from "@/lib/utils";
import type { ExecutionSession, TerminalSessionStatus } from "../executionContract";
import { sessionShortLabel } from "../executionModel";
import { SESSION_DIALOG_TABS_LABEL, sessionPurposeTitle } from "../sessionDialogCopy";

type Props = { sessions: ExecutionSession[]; selectedId: string; panelId: string; reader: boolean; onPick: (sessionId: string) => void };

const KEY_STEPS: Record<string, number> = { ArrowRight: 1, ArrowLeft: -1 };
const TAB_FRAME = "flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-1.5 text-left whitespace-nowrap transition-colors focus-visible:-outline-offset-2";
const SELECTED_TAB = "border-project bg-project-wash";
const IDLE_TAB = "border-line bg-raised hover:border-ink-3";
const ATTENTION_DOT = "bg-state-attention";
const STATUS_DOT: Record<TerminalSessionStatus, string> = { opening: "node-running bg-project", running: "node-running bg-project", waiting: "bg-clarify", asking: "bg-clarify", interrupted: ATTENTION_DOT, unconfirmed: ATTENTION_DOT, ended: "bg-ink-3", launch_failed: "bg-state-error" };

export const sessionTabDomId = (sessionId: string) => `session-tab-${sessionId}`;

export function SessionDialogTabs({ sessions, selectedId, panelId, reader, onPick }: Props) {
  const moveFocus = (event: KeyboardEvent) => {
    const step = KEY_STEPS[event.key];
    if (!step) return;
    const position = sessions.findIndex((session) => session.id === selectedId);
    const target = sessions[(position + step + sessions.length) % sessions.length]!;
    onPick(target.id);
    document.getElementById(sessionTabDomId(target.id))?.focus();
  };
  return (
    <div role="tablist" aria-label={SESSION_DIALOG_TABS_LABEL} onKeyDown={moveFocus} className="flex gap-2 overflow-x-auto">
      {sessions.map((session) => {
        const selected = session.id === selectedId;
        return (
          <button key={session.id} id={sessionTabDomId(session.id)} type="button" role="tab" aria-selected={selected} aria-controls={panelId} tabIndex={selected ? 0 : -1} onClick={() => onPick(session.id)} className={cn(TAB_FRAME, selected ? SELECTED_TAB : IDLE_TAB)}>
            <i aria-hidden="true" className={cn("size-2 shrink-0 rounded-full", STATUS_DOT[session.status])} />
            <span className={cn("text-sm", selected ? "font-semibold text-ink" : "font-medium text-ink-2")}>{sessionPurposeTitle(session)}</span>
            {" "}
            <span className="text-xs text-ink-2"><span suppressHydrationWarning className="font-mono tabular-nums">{formatMoment(session.openedAt)}</span> · {sessionShortLabel(session, { reader })}</span>
          </button>
        );
      })}
    </div>
  );
}
