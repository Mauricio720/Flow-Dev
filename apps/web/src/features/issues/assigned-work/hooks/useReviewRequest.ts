"use client";

import { useState } from "react";
import type { ReviewAction, ReviewCycleView } from "../reviewContract";
import type { AgentChoice } from "../terminalContract";
import type { ReviewStage } from "./useReviewStage";

type Input = { cycle: ReviewCycleView | null; request: ReviewStage["request"]; onMessage: (message: string | null) => void };

export function useReviewRequest({ cycle, request, onMessage }: Input) {
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const run = async (action: ReviewAction, choice?: AgentChoice) => {
    if (!cycle) return;
    setConfirming(false);
    setBusy(true);
    onMessage(null);
    onMessage(await request(cycle.id, cycle.revision, action, choice));
    setBusy(false);
  };
  return { busy, confirming, setConfirming, run };
}
