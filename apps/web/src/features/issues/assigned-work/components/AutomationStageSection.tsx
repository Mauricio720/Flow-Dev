import type { ReactNode } from "react";
import { AUTOMATION_STAGE_NAMES } from "../automationCopy";
import type { AutomationStage } from "../automationContract";
import { LOCKED_STAGE_NOTE } from "../automationFormCopy";

type Props = { stage: AutomationStage; locked: boolean; children: ReactNode };

export function AutomationStageSection({ stage, locked, children }: Props) {
  return (
    <fieldset disabled={locked} className="space-y-3 border-t border-line pt-3 disabled:opacity-60">
      <legend className="pr-2 text-sm font-semibold text-ink">{AUTOMATION_STAGE_NAMES[stage]}</legend>
      {locked ? <p className="text-xs text-ink-3">{LOCKED_STAGE_NOTE}</p> : null}
      {children}
    </fieldset>
  );
}
