"use client";

import type { KeyboardEvent } from "react";
import { formatMoment } from "@/lib/tasks/formatMoment";
import { cn } from "@/lib/utils";
import type { ExecutionSession } from "../executionContract";
import { sessionShortLabel } from "../executionModel";
import { SESSION_DIALOG_TABS_LABEL, sessionPurposeTitle } from "../sessionDialogCopy";

type Props = { sessions: ExecutionSession[]; selectedId: string; panelId: string; reader: boolean; onPick: (sessionId: string) => void };

const KEY_STEPS: Record<string, number> = { ArrowRight: 1, ArrowLeft: -1 };
const TAB_FRAME = "flex min-w-[168px] shrink-0 flex-col items-start rounded-lg px-2.5 py-2 text-left transition-colors focus-visible:-outline-offset-2";
const SELECTED_TAB = "bg-raised shadow-raised ring-1 ring-line";
const IDLE_TAB = "hover:bg-ink/5";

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
    <div role="tablist" aria-label={SESSION_DIALOG_TABS_LABEL} onKeyDown={moveFocus} className="flex shrink-0 gap-1 overflow-x-auto rounded-xl border border-line bg-surface p-1">
      {sessions.map((session) => {
        const selected = session.id === selectedId;
        return (
          <button key={session.id} id={sessionTabDomId(session.id)} type="button" role="tab" aria-selected={selected} aria-controls={panelId} tabIndex={selected ? 0 : -1} onClick={() => onPick(session.id)} className={cn(TAB_FRAME, selected ? SELECTED_TAB : IDLE_TAB)}>
            <span className={cn("block truncate text-sm leading-snug", selected ? "font-semibold text-ink" : "font-medium text-ink-2")}>{sessionPurposeTitle(session)}</span>
            <span className="block truncate text-xs text-ink-3"><span suppressHydrationWarning className="font-mono tabular-nums">{formatMoment(session.openedAt)}</span> · {sessionShortLabel(session, { reader })}</span>
          </button>
        );
      })}
    </div>
  );
}
