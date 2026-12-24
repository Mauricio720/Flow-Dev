"use client";

import { useEffect, useRef } from "react";
import type { TaskDetail } from "../contract";
import type { ReviewStep } from "../reviewContract";
import { REVIEW_PURPOSES, latestSessionOf } from "../sessionStageModel";
import { SessionTerminalButton } from "./SessionTerminalButton";

type Props = { detail: TaskDetail; step: ReviewStep | null; onMissing: () => Promise<void> | void; primary?: boolean };

export function ReviewSessionButton({ detail, step, onMissing, primary = false }: Props) {
  const requested = useRef<string | null>(null);
  const stepSessionId = step?.sessionId ?? null;
  const known = detail.execution.sessions.some((candidate) => candidate.id === stepSessionId);
  useEffect(() => {
    if (!stepSessionId || known || requested.current === stepSessionId) return;
    requested.current = stepSessionId;
    void onMissing();
  }, [stepSessionId, known, onMissing]);
  if (stepSessionId && !known) return null;
  const sessionId = stepSessionId ?? latestSessionOf(detail.execution.sessions, REVIEW_PURPOSES)?.id;
  return <SessionTerminalButton sessionId={sessionId} primary={primary} />;
}
