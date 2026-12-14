"use client";

import { useState } from "react";
import { fetchReviewContent } from "../reviewClient";
import type { ReviewCycleView } from "../reviewContract";
import { defaultReviewRound, hasReport, reviewReportKeyOf } from "../reviewRoundModel";
import type { TerminalScope } from "../terminalContract";
import { useKeyedFetch } from "./useKeyedFetch";

type Selection = { cycleId: string; round: number };

export function useReviewRounds(scope: TerminalScope, cycle: ReviewCycleView | null) {
  const [selection, setSelection] = useState<Selection | null>(null);
  const explicit = selection && selection.cycleId === cycle?.id ? selection.round : null;
  const selectedRound = explicit ?? (cycle ? defaultReviewRound(cycle.rounds) : null);
  const round = cycle?.rounds.find((candidate) => candidate.number === selectedRound);
  const reportKey = cycle && round && hasReport(round) ? reviewReportKeyOf(cycle.id, round) : null;
  const report = useKeyedFetch(reportKey, () => fetchReviewContent({ ...scope, cycleId: cycle!.id, round: round!.number }));
  const select = (number: number) => cycle && setSelection({ cycleId: cycle.id, round: number });
  return { selectedRound, select, report: { content: report.value, failed: report.failed } };
}

export type ReviewRoundsState = ReturnType<typeof useReviewRounds>;
