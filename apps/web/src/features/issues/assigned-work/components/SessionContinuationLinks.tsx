"use client";

import type { MouseEvent } from "react";
import type { ExecutionSession } from "../executionContract";
import { CONTINUATION_OF_LABEL, CONTINUES_IN_LABEL } from "../workAccountsCopy";
import { sessionTabDomId } from "./SessionDialogTabs";

type Props = { continuation: ExecutionSession["continuation"]; onOpen: (sessionId: string) => void };

function SessionLink({ sessionId, label, onOpen }: { sessionId: string; label: string; onOpen: Props["onOpen"] }) {
  const open = (event: MouseEvent) => {
    event.preventDefault();
    onOpen(sessionId);
  };
  return <a href={`#${sessionTabDomId(sessionId)}`} onClick={open} className="underline underline-offset-2 hover:text-ink">{label}</a>;
}

export function SessionContinuationLinks({ continuation, onOpen }: Props) {
  const { previousSessionId, successorSessionId } = continuation;
  if (!previousSessionId && !successorSessionId) return null;
  return (
    <p className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-2">
      {previousSessionId && <SessionLink sessionId={previousSessionId} label={CONTINUATION_OF_LABEL} onOpen={onOpen} />}
      {successorSessionId && <SessionLink sessionId={successorSessionId} label={CONTINUES_IN_LABEL} onOpen={onOpen} />}
    </p>
  );
}
