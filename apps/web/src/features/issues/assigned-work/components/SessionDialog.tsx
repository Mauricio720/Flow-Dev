"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { ChevronRightIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { useDialogFocus } from "@/hooks/useDialogFocus";
import type { ExecutionSession } from "../executionContract";
import type { TaskScope } from "../sessionContract";
import { SESSION_DIALOG_CLOSE_LABEL, SESSION_DIALOG_LOADING, SESSION_DIALOG_TITLE } from "../sessionDialogCopy";
import type { SessionDocument } from "../sessionDocumentsModel";
import { SessionDialogTabs, sessionTabDomId } from "./SessionDialogTabs";
import { SessionWorkspace } from "./SessionWorkspace";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";

type Props = { scope: TaskScope; sessions: ExecutionSession[]; initialId: string; reader: boolean; documents: SessionDocument[]; trigger: RefObject<HTMLButtonElement | null>; onClose: () => void };

const TITLE_ID = "session-dialog-title";
const PANEL_ID = "session-dialog-panel";

export function SessionDialog({ scope, sessions, initialId, reader, documents, trigger, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const [selectedId, setSelectedId] = useState(initialId);
  const selected = sessions.find((session) => session.id === selectedId) ?? null;
  useDialogFocus(true, false, onClose, { trigger, dialog, heading });
  useEffect(() => {
    const frame = requestAnimationFrame(() => heading.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, []);
  return (
    <dialog ref={dialog} open aria-modal="true" aria-labelledby={TITLE_ID} className="fixed inset-0 z-50 m-0 flex h-dvh max-h-none w-full max-w-none flex-col border-0 bg-raised p-0 text-ink">
      <header className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-2.5 border-b border-line bg-surface px-3 py-3 sm:px-5">
        <Button type="button" variant="tonal" size="sm" onClick={onClose}>
          <ChevronRightIcon aria-hidden="true" className="rotate-180" />
          {SESSION_DIALOG_CLOSE_LABEL}
        </Button>
        <span aria-hidden="true" className="hidden h-6 w-px bg-line sm:block" />
        <h2 id={TITLE_ID} ref={heading} tabIndex={-1} className="text-base font-semibold focus-visible:outline-hidden">{SESSION_DIALOG_TITLE}</h2>
        {sessions.length > 0 ? <div className="order-last min-w-0 basis-full lg:order-none lg:ml-auto lg:basis-auto"><SessionDialogTabs sessions={sessions} selectedId={selectedId} panelId={PANEL_ID} reader={reader} onPick={setSelectedId} /></div> : null}
      </header>
      <div id={PANEL_ID} role="tabpanel" className="flex min-h-0 flex-1 flex-col" aria-labelledby={selected ? sessionTabDomId(selected.id) : TITLE_ID}>
        {selected ? <SessionWorkspace scope={scope} session={selected} reader={reader} documents={documents} onOpenSession={setSelectedId} /> : <LoadingSkeleton label={SESSION_DIALOG_LOADING} shape="rows" className="mx-auto max-w-3xl p-5" />}
      </div>
    </dialog>
  );
}
