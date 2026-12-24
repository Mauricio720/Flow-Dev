"use client";

import { useEffect, useRef } from "react";
import type { TaskDetail } from "../contract";
import type { RegressionCycleView } from "../regressionContract";
import { REGRESSION_PURPOSES, latestSessionOf } from "../sessionStageModel";
import { SessionTerminalButton } from "./SessionTerminalButton";

type Props = { detail: TaskDetail; cycle: RegressionCycleView; onMissing: () => Promise<void> | void; primary?: boolean };

export function RegressionSessionButton({ detail, cycle, onMissing, primary = false }: Props) {
  const requested = useRef<string | null>(null);
  const current = cycle.state === "executing" ? cycle.sessions.execute : cycle.sessions.regression;
  const stepSessionId = current ?? cycle.sessions.regression ?? cycle.sessions.execute;
  const known = detail.execution.sessions.some((candidate) => candidate.id === stepSessionId);
  useEffect(() => {
    if (!stepSessionId || known || requested.current === stepSessionId) return;
    requested.current = stepSessionId;
    void onMissing();
  }, [stepSessionId, known, onMissing]);
  if (stepSessionId && !known) return null;
  const sessionId = stepSessionId ?? latestSessionOf(detail.execution.sessions, REGRESSION_PURPOSES)?.id;
  return <SessionTerminalButton sessionId={sessionId} primary={primary} />;
}
