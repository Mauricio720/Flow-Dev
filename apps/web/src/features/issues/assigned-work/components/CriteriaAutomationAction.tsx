"use client";

import { useEffect } from "react";
import { useAutomationContext } from "../automationContext";
import { APPROVE_AND_AUTOMATE_LABEL } from "../criteriaCopy";
import { offersAutomation } from "../automationModel";
import type { CriteriaView } from "../sessionContract";
import { AutomationFormAction } from "./AutomationFormAction";

function useRereadWithPendingCriteria(refresh: (() => Promise<void>) | undefined) {
  useEffect(() => {
    void refresh?.();
    return () => void refresh?.();
  }, [refresh]);
}

export function CriteriaAutomationAction({ criteria, onSettled }: { criteria: CriteriaView; onSettled: () => void }) {
  const automation = useAutomationContext();
  const view = automation?.view;
  useRereadWithPendingCriteria(automation?.operate ? automation.refresh : undefined);
  if (!automation?.operate || view?.route !== "direct" || !offersAutomation(view)) return null;
  const approveAndStart: typeof automation.start = async (config) => {
    const outcome = await automation.start(config, { criteriaId: criteria.id, artifactVersion: criteria.version });
    onSettled();
    return outcome;
  };
  return <AutomationFormAction automation={automation} label={APPROVE_AND_AUTOMATE_LABEL} title={APPROVE_AND_AUTOMATE_LABEL} submitLabel={APPROVE_AND_AUTOMATE_LABEL} defaults={view.defaults} lockedStages={[]} onSubmit={approveAndStart} />;
}
