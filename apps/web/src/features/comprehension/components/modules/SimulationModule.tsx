"use client";

import { useState } from "react";
import { SIMULATION_NOTICE, SIMULATION_RESULT_LABEL } from "../../experienceCopy";
import type { ModuleAccess, ModuleOf } from "../../moduleContract";
import { decideOutcomes, initialSelection, type Selection } from "../../outcomeModel";
import { ConditionField } from "./ConditionField";
import { OutcomeList } from "./OutcomeList";

type Props = { module: ModuleOf<"simulation">; access: ModuleAccess; selection: Selection | undefined; onChange: (selection: Selection) => void };

export function SimulationModule({ module, access, selection, onChange }: Props) {
  const [previous, setPrevious] = useState<Selection | null>(null);
  const current = selection ?? initialSelection(module);
  const change = (conditionId: string) => (optionIds: string[]) => {
    setPrevious(current);
    onChange({ ...current, [conditionId]: optionIds });
  };
  return (
    <div className="@container min-w-0 space-y-4">
      <p className="text-xs text-ink-3">{SIMULATION_NOTICE}</p>
      <div className="grid gap-4 @lg:grid-cols-2">
        {module.conditions.map((condition) => <ConditionField key={condition.id} condition={condition} selected={current[condition.id] ?? []} onChange={change(condition.id)} />)}
      </div>
      <div role="region" aria-label={SIMULATION_RESULT_LABEL} aria-live="polite" className="border-t border-line pt-3">
        <OutcomeList module={module} outcomes={decideOutcomes(module, current).outcomes} previous={previous ? decideOutcomes(module, previous).outcomes : null} access={access} />
      </div>
    </div>
  );
}
