"use client";

import { useState } from "react";
import type { ReviewCycleView } from "../reviewContract";
import { reviewRetryChoice } from "../reviewModel";
import type { AgentChoice } from "../terminalContract";

type Edited = { key: string; choice: AgentChoice };

export function useReviewRetryChoice(cycle: ReviewCycleView | null) {
  const [edited, setEdited] = useState<Edited | null>(null);
  if (!cycle) return null;
  const key = `${cycle.id}:${cycle.revision}`;
  const value = edited?.key === key ? edited.choice : reviewRetryChoice(cycle);
  return { cycle, value, change: (choice: AgentChoice) => setEdited({ key, choice }) };
}
