import type { CaseEntry } from "../../caseModel";
import { EXPECTED_LABEL, IMPACT_LABEL, OBSERVED_LABEL } from "../../interactiveCopy";
import type { ModuleAccess } from "../../moduleContract";
import { NOT_INFORMED, SEVERITY_LABEL, SITUATION_LABEL, STATE_LABEL } from "../../moduleCopy";
import { EvidenceButton } from "../evidence/EvidenceButton";

export function CaseDetail({ entry, access }: { entry: CaseEntry; access: ModuleAccess }) {
  const { item } = entry;
  const facts = [
    [EXPECTED_LABEL, item.expected],
    [OBSERVED_LABEL, item.observed],
    [IMPACT_LABEL, item.impact],
    [SEVERITY_LABEL, entry.severity],
    [SITUATION_LABEL, STATE_LABEL[entry.state]],
  ] as const;
  return (
    <div className="@container space-y-2 border-l-2 border-ink-3 pl-3">
      <dl className="grid gap-2 @lg:grid-cols-2">
        {facts.map(([label, value]) => <div key={label}><dt className="text-xs text-ink-3">{label}</dt><dd className="max-w-[65ch] text-sm text-ink-2 [overflow-wrap:anywhere]">{value ?? NOT_INFORMED}</dd></div>)}
      </dl>
      <EvidenceButton label={item.title} unitIds={[item.mainUnitId, ...item.unitIds]} access={access} />
    </div>
  );
}
