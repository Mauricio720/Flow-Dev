"use client";

import { useAutomationContext, type AutomationContextValue } from "../automationContext";
import type { AutomationView } from "../automationContract";
import { AUTOMATION_EDIT_LABEL, AUTOMATION_EDIT_SUBMIT_LABEL, AUTOMATION_EDIT_TITLE } from "../automationCopy";
import { offersAutomationButton, stageTabOf } from "../automationModel";
import { useSessionDialog } from "../sessionDialogContext";
import { AutomationBanner } from "./AutomationBanner";
import { AutomationFormAction } from "./AutomationFormAction";
import { AutomationStartAction } from "./AutomationStartAction";

function RunningAutomation({ context, automation }: { context: AutomationContextValue; automation: AutomationView }) {
  const dialog = useSessionDialog();
  const showSession = (sessionId: string) => dialog?.show(sessionId);
  const showStage = (stage: AutomationView["stage"]) => {
    if (stageTabOf(stage, context.view?.route ?? "plan")) return context.showStage(stage);
    if (automation.sessionId) showSession(automation.sessionId);
  };
  const edit = <AutomationFormAction automation={context} label={AUTOMATION_EDIT_LABEL} title={AUTOMATION_EDIT_TITLE} submitLabel={AUTOMATION_EDIT_SUBMIT_LABEL} defaults={automation.config} lockedStages={automation.lockedStages} onSubmit={context.update} />;
  return <AutomationBanner automation={automation} reader={!context.operate} busy={context.busy} failure={context.failure} editAction={edit} onPause={() => void context.pause()} onResume={() => void context.resume()} onCancel={() => void context.cancel()} onShowStage={showStage} onShowSession={showSession} />;
}

export function AutomationArea() {
  const context = useAutomationContext();
  if (!context?.view) return null;
  const { automation } = context.view;
  return (
    <>
      {automation ? <RunningAutomation context={context} automation={automation} /> : null}
      {context.operate && offersAutomationButton(context.view) ? <AutomationStartAction automation={context} /> : null}
    </>
  );
}
