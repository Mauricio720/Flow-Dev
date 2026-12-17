"use client";

import { useRef, useState } from "react";
import { acceptExecutionReview, guideExecutionReview } from "../executionReviewClient";
import type { TerminalScope } from "../terminalContract";
import { failureMessage } from "./useSessionActions";

type Settled = () => void | Promise<void>;

export function useExecutionReviewDecision(scope: TerminalScope, sessionId: string, onSettled: Settled) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const keys = useRef(new Map<string, string>());
  const keyFor = (slot: string) => {
    const known = keys.current.get(slot);
    if (known) return known;
    const created = crypto.randomUUID();
    keys.current.set(slot, created);
    return created;
  };
  async function run(call: () => Promise<unknown>) {
    setPending(true);
    setError(null);
    try {
      await call();
    } catch (failure) {
      setError(failureMessage(failure));
    } finally {
      setPending(false);
      await onSettled();
    }
  }
  const accept = () => run(() => acceptExecutionReview(scope, { sessionId, requestKey: keyFor("accept") }));
  const guide = (guidance: string) => run(() => guideExecutionReview(scope, { sessionId, requestKey: keyFor(`guide:${guidance}`), guidance }));
  return { pending, error, accept, guide };
}

export type ExecutionReviewDecisionState = ReturnType<typeof useExecutionReviewDecision>;
