"use client";

import { useState } from "react";
import { fetchRegressionContent } from "../regressionClient";
import type { RegressionCycleView } from "../regressionContract";
import { defaultRegressionRound } from "../regressionModel";
import type { TerminalScope } from "../terminalContract";
import { useKeyedFetch } from "./useKeyedFetch";

type Selection = { cycleId: string; round: number };

const FAILED_STATE = "failed";

export function useRegressionContent(scope: TerminalScope, cycle: RegressionCycleView | null) {
  const [selection, setSelection] = useState<Selection | null>(null);
  const explicit = selection && selection.cycleId === cycle?.id ? selection.round : null;
  const fallback = cycle && cycle.state !== FAILED_STATE ? defaultRegressionRound(cycle.rounds) : null;
  const selectedRound = explicit ?? fallback;
  const round = cycle?.rounds.find((candidate) => candidate.number === selectedRound);
  const reportKey = cycle && round?.reportVersionId && round.verdict ? `${cycle.id}:${round.number}:${round.reportVersionId}` : null;
  const report = useKeyedFetch(reportKey, () => fetchRegressionContent({ ...scope, cycleId: cycle!.id, round: round!.number }));
  const select = (number: number) => cycle && setSelection({ cycleId: cycle.id, round: number });
  return { selectedRound, select, report: { content: report.value, failed: report.failed } };
}
