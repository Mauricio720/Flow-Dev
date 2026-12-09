"use client";

import { useState } from "react";
import type { QaAction, QaCycleView } from "../qaContract";
import type { QaRetryAgents } from "./useQaActions";
import type { QaTab } from "./useQaTab";

type Input = { cycle: QaCycleView | null; request: QaTab["request"] };

export function useQaRequest({ cycle, request }: Input) {
  const [busy, setBusy] = useState(false);
  const run = async (action: QaAction, agents?: QaRetryAgents): Promise<string | null> => {
    if (!cycle) return null;
    setBusy(true);
    const message = await request(cycle.id, cycle.revision, action, agents);
    setBusy(false);
    return message;
  };
  return { busy, run };
}

export type QaRequestControls = ReturnType<typeof useQaRequest>;
