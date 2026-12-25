import { DECIDED_BY, DEFAULT_RESULT, enteredText, leftText, UNCHANGED_RESULT, UNSPECIFIED_CASE } from "../../interactiveCopy";
import type { ModuleAccess, ModuleOf } from "../../moduleContract";
import { outcomeChanges, type Decision } from "../../outcomeModel";
import { EvidenceButton } from "../evidence/EvidenceButton";

type Module = ModuleOf<"simulation">;
type Props = { module: Module; outcomes: Decision[]; previous: Decision[] | null; access: ModuleAccess };

function ruleText(module: Module, ruleId: string | null) {
  const rule = module.rules.find((item) => item.id === ruleId);
  if (!rule) return DEFAULT_RESULT;
  const parts = rule.when.map((when) => {
    const condition = module.conditions.find((item) => item.id === when.conditionId);
    return `${condition?.label}: ${condition?.options.find((option) => option.id === when.optionId)?.label}`;
  });
  return `${DECIDED_BY}: ${parts.join(" e ")}`;
}

function Changes({ outcomes, previous }: { outcomes: Decision[]; previous: Decision[] }) {
  const { entered, left } = outcomeChanges(outcomes, previous);
  const lines = [...entered.map((item) => enteredText(item.outcome.title)), ...left.map((item) => leftText(item.outcome.title))];
  return <ul className="text-xs text-ink-3">{(lines.length ? lines : [UNCHANGED_RESULT]).map((line) => <li key={line}>{line}</li>)}</ul>;
}

export function OutcomeList({ module, outcomes, previous, access }: Props) {
  return (
    <div className="space-y-3">
      {outcomes.length ? null : <p className="text-sm font-semibold text-ink">{UNSPECIFIED_CASE}</p>}
      {outcomes.map(({ outcome, ruleId, unitIds }) => (
        <div key={ruleId ?? "padrao"} data-outcome={ruleId ?? "padrao"} className="space-y-1">
          <p className="flex items-center gap-2 text-sm font-semibold text-ink">{outcome.title}<EvidenceButton label={outcome.title} unitIds={unitIds} access={access} /></p>
          <p className="max-w-[65ch] text-sm text-ink-2 [overflow-wrap:anywhere]">{outcome.detail}</p>
          <p className="text-xs text-ink-3">{ruleText(module, ruleId)}</p>
        </div>
      ))}
      {previous ? <Changes outcomes={outcomes} previous={previous} /> : null}
    </div>
  );
}
