"use client";

import { useEffect, useEffectEvent } from "react";
import { useArtifactViewer } from "../hooks/useArtifactViewer";
import type { SessionDocumentsState } from "../hooks/useSessionDocuments";
import type { SessionDocument } from "../sessionDocumentsModel";
import type { TerminalScope } from "../terminalContract";
import { ArtifactViewer } from "./ArtifactViewer";
import { DocumentReading } from "./DocumentReading";
import { SessionDocumentList } from "./SessionDocumentList";

type OpenProps = { scope: TerminalScope; item: SessionDocument };

function OpenSessionDocument({ scope, item }: OpenProps) {
  const viewer = useArtifactViewer(scope);
  const load = useEffectEvent((id: string) => void viewer.open(id));
  useEffect(() => load(item.id), [item.id, item.revision]);
  const text = <ArtifactViewer viewer={viewer} closable={false} />;
  if (!item.document) return text;
  return <DocumentReading projectId={scope.projectId} document={item.document} version={item.version} awaitsExperience>{text}</DocumentReading>;
}

export function SessionDocuments({ scope, state }: { scope: TerminalScope; state: SessionDocumentsState }) {
  return (
    <div className="flex h-full min-h-0 flex-col">
      <SessionDocumentList state={state} />
      {state.active ? (
        <div key={state.active.id} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6">
          <OpenSessionDocument scope={scope} item={state.active} />
        </div>
      ) : null}
    </div>
  );
}
