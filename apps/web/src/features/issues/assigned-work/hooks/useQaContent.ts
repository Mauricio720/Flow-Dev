"use client";

import { useState } from "react";
import { useQaBugs } from "./useQaBugs";
import { fetchQaContent, fetchQaPlan } from "../qaClient";
import type { QaCycleView } from "../qaContract";
import { defaultQaRound, planKeyOf, reportKeyOf } from "../qaModel";
import type { TerminalScope } from "../terminalContract";
import { useKeyedFetch } from "./useKeyedFetch";

type Selection = { cycleId: string; round: number };

export function useQaContent(scope: TerminalScope, cycle: QaCycleView | null) {
  const [selection, setSelection] = useState<Selection | null>(null);
  const explicit = selection && selection.cycleId === cycle?.id ? selection.round : null;
  const selectedRound = explicit ?? (cycle ? defaultQaRound(cycle.rounds) : null);
  const round = cycle?.rounds.find((candidate) => candidate.number === selectedRound);
  const reportKey = cycle && round?.reportPath && round.verdict ? reportKeyOf(cycle.id, round) : null;
  const report = useKeyedFetch(reportKey, () => fetchQaContent({ ...scope, cycleId: cycle!.id, round: round!.number }));
  const plan = useKeyedFetch(cycle ? planKeyOf(cycle) : null, () => fetchQaPlan({ ...scope, cycleId: cycle!.id }));
  const bugs = useQaBugs(scope, cycle);
  const select = (number: number) => cycle && setSelection({ cycleId: cycle.id, round: number });
  return { selectedRound, select, report: { content: report.value, failed: report.failed }, plan: { view: plan.value, failed: plan.failed }, bugs };
}
