import { useId } from "react";
import { SAME_REVIEWER } from "../launchPurposeModel";
import { OTHER_REVIEWER_LABEL, REVIEWER_FIELD_LABEL, SAME_REVIEWER_LABEL } from "../executionReviewCopy";
import type { AgentChoice, AgentOption, ReviewerChoice } from "../terminalContract";
import { AgentChoiceField } from "./AgentChoiceField";

type Props = { agents: AgentOption[]; value: ReviewerChoice; fallback: AgentChoice; disabled?: boolean; onChange: (value: ReviewerChoice) => void };
type ModeProps = { name: string; label: string; checked: boolean; onPick: () => void };

function ModeRadio({ name, label, checked, onPick }: ModeProps) {
  return (
    <label className="flex items-center gap-2 text-sm text-ink">
      <input type="radio" name={name} checked={checked} onChange={onPick} className="size-4 accent-primary" />
      {label}
    </label>
  );
}

export function ReviewerChoiceField({ agents, value, fallback, disabled = false, onChange }: Props) {
  const name = useId();
  return (
    <fieldset disabled={disabled} className="space-y-3">
      <legend className="text-sm font-medium text-ink">{REVIEWER_FIELD_LABEL}</legend>
      <ModeRadio name={name} label={SAME_REVIEWER_LABEL} checked={value.mode === "same"} onPick={() => onChange(SAME_REVIEWER)} />
      <ModeRadio name={name} label={OTHER_REVIEWER_LABEL} checked={value.mode === "other"} onPick={() => onChange({ mode: "other", choice: fallback })} />
      {value.mode === "other" && <AgentChoiceField compact agents={agents} value={value.choice} onChange={(choice) => onChange({ mode: "other", choice })} />}
    </fieldset>
  );
}
