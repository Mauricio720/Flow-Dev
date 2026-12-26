import type { AutomationContextValue } from "../automationContext";
import { AUTOMATE_LABEL, AUTOMATION_START_SUBMIT_LABEL } from "../automationCopy";
import { AutomationFormAction } from "./AutomationFormAction";

export function AutomationStartAction({ automation }: { automation: AutomationContextValue }) {
  const defaults = automation.view?.defaults;
  if (!defaults) return null;
  return (
    <div className="ml-auto flex justify-end">
      <AutomationFormAction automation={automation} label={AUTOMATE_LABEL} title={AUTOMATE_LABEL} submitLabel={AUTOMATION_START_SUBMIT_LABEL} defaults={defaults} lockedStages={[]} onSubmit={(config) => automation.start(config)} />
    </div>
  );
}
