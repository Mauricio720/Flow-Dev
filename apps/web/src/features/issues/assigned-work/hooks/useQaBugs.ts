"use client";

import { useCallback, useState } from "react";
import { fetchQaBugs } from "../qaClient";
import type { QaCycleView } from "../qaContract";
import type { TerminalScope } from "../terminalContract";
import { useKeyedFetch } from "./useKeyedFetch";

export function useQaBugs(scope: TerminalScope, cycle: QaCycleView | null) {
  const [openedCycleId, setOpenedCycleId] = useState<string | null>(null);
  const cycleId = cycle?.id ?? null;
  const verdictRounds = cycle?.rounds.filter((round) => round.verdict !== null).length ?? 0;
  const wanted = cycleId !== null && openedCycleId === cycleId && verdictRounds > 0;
  const bugs = useKeyedFetch(wanted ? `${cycleId}:${verdictRounds}` : null, () => fetchQaBugs({ ...scope, cycleId: cycleId! }));
  const open = useCallback(() => setOpenedCycleId(cycleId), [cycleId]);
  return { view: bugs.value, failed: bugs.failed, hasVerdict: verdictRounds > 0, open };
}
