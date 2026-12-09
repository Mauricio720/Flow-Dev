"use client";

import { useState } from "react";
import type { ReviewAction, ReviewCycleView } from "../reviewContract";
import type { ReviewStage } from "./useReviewStage";

type Input = { cycle: ReviewCycleView | null; request: ReviewStage["request"]; onMessage: (message: string | null) => void };

export function useReviewRequest({ cycle, request, onMessage }: Input) {
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const run = async (action: ReviewAction) => {
    if (!cycle) return;
    setConfirming(false);
    setBusy(true);
    onMessage(null);
    onMessage(await request(cycle.id, cycle.revision, action));
    setBusy(false);
  };
  return { busy, confirming, setConfirming, run };
}
