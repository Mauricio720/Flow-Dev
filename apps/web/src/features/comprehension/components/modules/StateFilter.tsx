import { ALL_OPTION, SITUATION_LABEL, STATE_LABEL, type UnitState } from "../../moduleCopy";

type Props = { states: UnitState[]; value: UnitState | ""; onChange: (state: UnitState | "") => void };

export function StateFilter({ states, value, onChange }: Props) {
  return (
    <label className="flex items-center gap-2 text-sm text-ink-2">
      {SITUATION_LABEL}
      <select value={value} onChange={(event) => onChange(event.target.value as UnitState | "")} className="h-9 rounded-md border border-line bg-raised px-2 text-ink">
        <option value="">{ALL_OPTION}</option>
        {states.map((state) => <option key={state} value={state}>{STATE_LABEL[state]}</option>)}
      </select>
    </label>
  );
}
