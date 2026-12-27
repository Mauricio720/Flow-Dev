"use client";

import { useState, type ReactNode } from "react";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { cn } from "@/lib/utils";
import type { ExecutionSession } from "../executionContract";
import { useSessionDocuments } from "../hooks/useSessionDocuments";
import type { TaskScope } from "../sessionContract";
import type { SessionDocument } from "../sessionDocumentsModel";
import { SESSION_VIEW_LABEL, type SessionView } from "../sessionWorkspaceCopy";
import { SessionDialogPanel } from "./SessionDialogPanel";
import { SessionDocuments } from "./SessionDocuments";
import { SessionViewTabs, sessionViewPanelId } from "./SessionViewTabs";

type Props = { scope: TaskScope; session: ExecutionSession; reader: boolean; documents: SessionDocument[]; onOpenSession: (sessionId: string) => void };
type PaneProps = { view: SessionView; hidden: boolean; className?: string; children: ReactNode };

const NARROW_QUERY = "(max-width: 1023px)";
const SPLIT_GRID = "lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]";

function Pane({ view, hidden, className, children }: PaneProps) {
  return (
    <div id={sessionViewPanelId(view)} role="tabpanel" aria-label={SESSION_VIEW_LABEL[view]} inert={hidden} className={cn("col-start-1 row-start-1 min-h-0 min-w-0", hidden && "invisible", className)}>{children}</div>
  );
}

export function SessionWorkspace({ scope, session, reader, documents, onOpenSession }: Props) {
  const state = useSessionDocuments(documents);
  const narrow = useMediaQuery(NARROW_QUERY);
  const [view, setView] = useState<SessionView>("conversation");
  const [awaiting, setAwaiting] = useState(false);
  const hasDocuments = documents.length > 0;
  const hides = (item: SessionView) => narrow && hasDocuments && view !== item;
  return (
    <>
      {hasDocuments ? <SessionViewTabs view={view} awaiting={awaiting} onPick={setView} /> : null}
      <div className={cn("grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)]", hasDocuments && SPLIT_GRID)}>
        <Pane view="conversation" hidden={hides("conversation")}>
          <div className={cn("mx-auto flex h-full min-h-0 flex-col gap-3 overflow-y-auto p-3 sm:px-5", !hasDocuments && (awaiting ? "max-w-6xl" : "max-w-4xl"))}>
            <SessionDialogPanel scope={scope} session={session} reader={reader} onOpenSession={onOpenSession} onAwaitingChange={setAwaiting} />
          </div>
        </Pane>
        {hasDocuments ? (
          <Pane view="document" hidden={hides("document")} className="bg-ground lg:col-start-2 lg:border-l lg:border-line">
            <SessionDocuments scope={scope} state={state} />
          </Pane>
        ) : null}
      </div>
    </>
  );
}
