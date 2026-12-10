"use client";

import { useEffect, useRef } from "react";
import type { TaskDetail } from "../contract";
import { SessionTerminalButton } from "./SessionTerminalButton";

type Props = { detail: TaskDetail; sessionId: string | null; onMissing: () => Promise<void> | void };

export function ManualTestSessionButton({ detail, sessionId, onMissing }: Props) {
  const requested = useRef<string | null>(null);
  const known = detail.execution.sessions.some((candidate) => candidate.id === sessionId);
  useEffect(() => {
    if (!sessionId || known || requested.current === sessionId) return;
    requested.current = sessionId;
    void onMissing();
  }, [sessionId, known, onMissing]);
  return <SessionTerminalButton sessionId={sessionId} />;
}
