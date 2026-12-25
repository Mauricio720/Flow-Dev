import { ALL_STEPS_LABEL, SCENARIOS_LABEL, scenarioText } from "../../interactiveCopy";
import type { ModuleAccess, ModuleOf } from "../../moduleContract";
import { EvidenceButton } from "../evidence/EvidenceButton";

type Props = { scenarios: ModuleOf<"journey">["scenarios"]; stepLabels: Record<string, string>; selected: string | null; access: ModuleAccess; onSelect: (id: string | null) => void };

const CHOICE = "rounded-full border border-line px-3 py-1 text-sm text-ink-2 aria-pressed:border-2 aria-pressed:border-ink aria-pressed:font-semibold aria-pressed:text-ink";

export function ScenarioPicker({ scenarios, stepLabels, selected, access, onSelect }: Props) {
  const scenario = scenarios.find((item) => item.id === selected);
  return (
    <div className="space-y-1">
      <div role="group" aria-label={SCENARIOS_LABEL} className="flex flex-wrap gap-2">
        <button type="button" aria-pressed={!scenario} onClick={() => onSelect(null)} className={CHOICE}>{ALL_STEPS_LABEL}</button>
        {scenarios.map((item) => <button key={item.id} type="button" aria-pressed={item.id === selected} onClick={() => onSelect(item.id)} className={CHOICE}>{item.label}</button>)}
      </div>
      <p aria-live="polite" className="text-sm font-medium text-ink">
        {scenario ? <>{scenarioText(scenario.label)}: etapas {scenario.stepIds.map((id) => stepLabels[id] ?? id).join(", ")} <EvidenceButton label={scenario.label} unitIds={scenario.unitIds} access={access} /></> : null}
      </p>
    </div>
  );
}
