"use client";

import { useEffect, useRef, useState, type MouseEvent, type RefObject } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useDialogFocus } from "@/hooks/useDialogFocus";
import type { ExecutionSession } from "../executionContract";
import type { TaskScope } from "../sessionContract";
import { SESSION_DIALOG_CLOSE_LABEL, SESSION_DIALOG_LOADING, SESSION_DIALOG_TITLE } from "../sessionDialogCopy";
import { FLOW_DEV_RUNTIME, SessionDialogPanel } from "./SessionDialogPanel";
import { SessionDialogTabs, sessionTabDomId } from "./SessionDialogTabs";

type Props = { scope: TaskScope; sessions: ExecutionSession[]; initialId: string; reader: boolean; trigger: RefObject<HTMLButtonElement | null>; onClose: () => void };

const TITLE_ID = "session-dialog-title";
const PANEL_ID = "session-dialog-panel";

export function SessionDialog({ scope, sessions, initialId, reader, trigger, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const [selectedId, setSelectedId] = useState(initialId);
  const selected = sessions.find((session) => session.id === selectedId) ?? null;
  useDialogFocus(true, false, onClose, { trigger, dialog, heading });
  useEffect(() => {
    const frame = requestAnimationFrame(() => heading.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, []);
  const closeOnBackdrop = (event: MouseEvent<HTMLDialogElement>) => {
    if (event.target === event.currentTarget) onClose();
  };
  return (
    <dialog ref={dialog} open aria-modal="true" aria-labelledby={TITLE_ID} onClick={closeOnBackdrop} className="fixed inset-0 z-50 m-0 flex min-h-full w-full max-w-none items-center justify-center border-0 bg-black/40 p-3 backdrop:bg-black/40 sm:p-6">
      <section className={cn("flex max-h-[calc(100dvh-2rem)] w-full max-w-3xl flex-col gap-4 overflow-hidden rounded-xl border border-line bg-raised p-5 text-ink shadow-raised sm:p-6", selected?.runtime === FLOW_DEV_RUNTIME && "h-[calc(100dvh-2rem)]")}>
        <header className="flex shrink-0 items-center justify-between gap-3">
          <h2 id={TITLE_ID} ref={heading} tabIndex={-1} className="text-lg font-semibold">{SESSION_DIALOG_TITLE}</h2>
          <Button type="button" variant="ghost" size="sm" onClick={onClose}>{SESSION_DIALOG_CLOSE_LABEL}</Button>
        </header>
        {sessions.length > 0 ? <SessionDialogTabs sessions={sessions} selectedId={selectedId} panelId={PANEL_ID} reader={reader} onPick={setSelectedId} /> : null}
        <div id={PANEL_ID} role="tabpanel" className="flex min-h-0 flex-1 flex-col gap-4" aria-labelledby={selected ? sessionTabDomId(selected.id) : TITLE_ID}>
          {selected ? <SessionDialogPanel scope={scope} session={selected} reader={reader} onOpenSession={setSelectedId} /> : <p role="status" className="text-sm text-ink-2">{SESSION_DIALOG_LOADING}</p>}
        </div>
      </section>
    </dialog>
  );
}
