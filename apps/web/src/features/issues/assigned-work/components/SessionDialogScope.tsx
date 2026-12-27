"use client";

import { useCallback, useMemo, useRef, useState, type ReactNode } from "react";
import type { ExecutionSession } from "../executionContract";
import { useDialogHistory } from "../hooks/useDialogHistory";
import { SessionDialogContext, type SessionDialogControl } from "../sessionDialogContext";
import type { TaskScope } from "../sessionContract";
import type { SessionDocument } from "../sessionDocumentsModel";
import { SessionDialog } from "./SessionDialog";

type Props = { scope: TaskScope; sessions: ExecutionSession[]; reader: boolean; documents?: SessionDocument[]; children: ReactNode };
const NO_DOCUMENTS: SessionDocument[] = [];
type Opened = { sessionId: string; nonce: number };

export function SessionDialogScope({ scope, sessions, reader, documents = NO_DOCUMENTS, children }: Props) {
  const [opened, setOpened] = useState<Opened | null>(null);
  const returnTo = useRef<HTMLElement | null>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const dismiss = useCallback(() => {
    setOpened(null);
    requestAnimationFrame(() => {
      if (returnTo.current?.isConnected) returnTo.current.focus();
    });
  }, []);
  const history = useDialogHistory(dismiss);
  const show = useCallback((sessionId: string, target?: HTMLElement | null) => {
    returnTo.current = target ?? (document.activeElement instanceof HTMLElement ? document.activeElement : null);
    history.enter();
    setOpened((current) => ({ sessionId, nonce: (current?.nonce ?? 0) + 1 }));
  }, [history]);
  const close = useCallback(() => {
    dismiss();
    history.leave();
  }, [dismiss, history]);
  const control = useMemo<SessionDialogControl>(() => ({ sessions, reader, show }), [sessions, reader, show]);
  return (
    <SessionDialogContext.Provider value={control}>
      {children}
      {opened ? <SessionDialog key={opened.nonce} scope={scope} sessions={sessions} initialId={opened.sessionId} reader={reader} documents={documents} trigger={trigger} onClose={close} /> : null}
    </SessionDialogContext.Provider>
  );
}
