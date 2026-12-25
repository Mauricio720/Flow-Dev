import { ALL_OPTION, SEVERITY_LABEL, SITUATION_LABEL, STATE_LABEL, type UnitState } from "../../moduleCopy";
import type { CaseFilter } from "../../caseModel";

type Props = { severities: string[]; states: UnitState[]; filter: CaseFilter; onChange: (filter: CaseFilter) => void };
type Option = { value: string; label: string };

function Picker({ label, value, options, onChange }: { label: string; value: string; options: Option[]; onChange: (value: string) => void }) {
  if (!options.length) return null;
  return (
    <label className="flex items-center gap-2 text-sm text-ink-2">
      {label}
      <select value={value} onChange={(event) => onChange(event.target.value)} className="h-9 rounded-md border border-line bg-raised px-2 text-ink">
        <option value="">{ALL_OPTION}</option>
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
    </label>
  );
}

export function CaseFilters({ severities, states, filter, onChange }: Props) {
  return (
    <div className="flex flex-wrap gap-3">
      <Picker label={SEVERITY_LABEL} value={filter.severity} options={severities.map((value) => ({ value, label: value }))} onChange={(severity) => onChange({ ...filter, severity })} />
      <Picker label={SITUATION_LABEL} value={filter.state} options={states.map((value) => ({ value, label: STATE_LABEL[value] }))} onChange={(state) => onChange({ ...filter, state })} />
    </div>
  );
}
