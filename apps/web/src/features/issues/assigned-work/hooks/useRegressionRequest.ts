"use client";

import { useState } from "react";
import type { RegressionAction, RegressionCycleView } from "../regressionContract";
import type { RegressionAgents } from "./useRegressionActions";
import type { RegressionTab } from "./useRegressionTab";

type Input = { cycle: RegressionCycleView | null; request: RegressionTab["request"] };

export function useRegressionRequest({ cycle, request }: Input) {
  const [busy, setBusy] = useState(false);
  const run = async (action: RegressionAction, agents?: RegressionAgents): Promise<string | null> => {
    if (!cycle) return null;
    setBusy(true);
    const message = await request(cycle.id, cycle.revision, action, agents);
    setBusy(false);
    return message;
  };
  return { busy, run };
}

export type RegressionRequestControls = ReturnType<typeof useRegressionRequest>;
