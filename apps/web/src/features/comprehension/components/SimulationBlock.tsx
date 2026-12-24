"use client";

import { useId, useState } from "react";
import type { EvidenceAccess, SimulationBlockData } from "../experienceContract";
import { SIMULATION_NOTICE, SIMULATION_RESULT_LABEL } from "../experienceCopy";
import { decideOutcome, initialSelection } from "../simulationModel";
import { unitsOf } from "../unitLookup";
import { UnitEvidence } from "./UnitEvidence";

type Condition = SimulationBlockData["conditions"][number];
type ConditionProps = { condition: Condition; name: string; selected: string | undefined; onSelect: (optionId: string) => void };

function ConditionGroup({ condition, name, selected, onSelect }: ConditionProps) {
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium text-ink">{condition.label}</legend>
      {condition.options.map((option) => (
        <label key={option.id} className="flex cursor-pointer items-center gap-3 rounded-md border border-line p-3 text-sm text-ink-2 has-[:checked]:border-ink-3 has-[:checked]:font-medium has-[:checked]:text-ink">
          <input type="radio" name={name} value={option.id} checked={selected === option.id} onChange={() => onSelect(option.id)} className="size-4 accent-primary" />
          {option.label}
        </label>
      ))}
    </fieldset>
  );
}

export function SimulationBlock({ block, access }: { block: SimulationBlockData; access: EvidenceAccess }) {
  const [selection, setSelection] = useState(() => initialSelection(block));
  const groupId = useId();
  const decision = decideOutcome(block, selection);
  const select = (conditionId: string) => (optionId: string) => setSelection((current) => ({ ...current, [conditionId]: optionId }));
  return (
    <div className="space-y-4 rounded-xl border border-line bg-raised p-4">
      <p className="text-xs text-ink-3">{SIMULATION_NOTICE}</p>
      <div className="grid gap-4 sm:grid-cols-2">
        {block.conditions.map((condition) => <ConditionGroup key={condition.id} condition={condition} name={`${groupId}-${condition.id}`} selected={selection[condition.id]} onSelect={select(condition.id)} />)}
      </div>
      <div role="region" aria-label={SIMULATION_RESULT_LABEL} aria-live="polite" className="space-y-2 border-t border-line pt-3">
        <p className="text-sm font-semibold text-ink">{decision.outcome.title}</p>
        <p className="text-sm text-ink-2">{decision.outcome.detail}</p>
        <UnitEvidence units={unitsOf(access.unitsById, decision.unitIds)} onOpenSource={access.onOpenSource} />
      </div>
    </div>
  );
}
