"use client";

import { useEffect, useRef } from "react";
import type { TaskDetail } from "../contract";
import type { QaCycleView } from "../qaContract";
import { QA_PURPOSES, latestSessionOf } from "../sessionStageModel";
import { SessionTerminalButton } from "./SessionTerminalButton";

type Props = { detail: TaskDetail; cycle: QaCycleView; onMissing: () => Promise<void> | void; primary?: boolean };

const EXECUTE_ROLE = "execute";

export function QaSessionButton({ detail, cycle, onMissing, primary = false }: Props) {
  const requested = useRef<string | null>(null);
  const current = cycle.stepRole === EXECUTE_ROLE ? cycle.sessions.execute : cycle.sessions.qa;
  const stepSessionId = current ?? cycle.sessions.qa ?? cycle.sessions.execute;
  const known = detail.execution.sessions.some((candidate) => candidate.id === stepSessionId);
  useEffect(() => {
    if (!stepSessionId || known || requested.current === stepSessionId) return;
    requested.current = stepSessionId;
    void onMissing();
  }, [stepSessionId, known, onMissing]);
  if (stepSessionId && !known) return null;
  const sessionId = stepSessionId ?? latestSessionOf(detail.execution.sessions, QA_PURPOSES)?.id;
  return <SessionTerminalButton sessionId={sessionId} primary={primary} />;
}
