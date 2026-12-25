import type { Plan } from "@flow-dev/api";
import type { ModuleAccess } from "../../moduleContract";
import { OPENING_LABEL, TYPICAL_MISTAKE_LABEL } from "../../moduleCopy";
import { EvidenceButton } from "../evidence/EvidenceButton";

export function Opening({ plan, access }: { plan: Plan; access: ModuleAccess }) {
  const mistake = plan.typicalMistake;
  return (
    <section aria-label={OPENING_LABEL} className="max-w-[65ch] space-y-2">
      <p className="text-[17px] leading-relaxed text-ink [overflow-wrap:anywhere]">{plan.mentalModel}</p>
      {mistake ? (
        <p className="text-sm text-ink-2 [overflow-wrap:anywhere]">
          <span className="font-semibold text-sense-attention-ink">{TYPICAL_MISTAKE_LABEL}: </span>{mistake.text} <EvidenceButton label={TYPICAL_MISTAKE_LABEL} unitIds={mistake.unitIds} access={access} />
        </p>
      ) : null}
    </section>
  );
}
