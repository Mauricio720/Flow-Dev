"use client";

import { useManualActionsHidden } from "../hooks/useManualActionsHidden";
import { useStartedRegressionDialog } from "../hooks/useStartedRegressionDialog";
import { RERUN_REGRESSION_LABEL } from "../publicationCopy";
import { regressionBar } from "../regressionBarModel";
import type { RegressionRerun } from "../regressionRerunContext";
import { RegressionStartAction } from "./RegressionStartAction";

export function RegressionRerunAction({ rerun }: { rerun: RegressionRerun }) {
  const start = useStartedRegressionDialog(rerun.start, rerun.view.cycle?.sessions.regression ?? null);
  const locked = useManualActionsHidden();
  const visible = !locked && regressionBar({ view: rerun.view, reader: false }).actions.includes("rerun");
  return <RegressionStartAction view={rerun.view} agents={rerun.agents} start={start} action="rerun" visible={visible} primary={false} triggerLabel={RERUN_REGRESSION_LABEL} />;
}
