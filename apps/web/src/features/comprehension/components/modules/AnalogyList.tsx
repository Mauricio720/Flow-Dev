import type { ModuleAccess, ModuleOf } from "../../moduleContract";
import { ANALOGY_LABEL } from "../../moduleCopy";
import { EvidenceButton } from "../evidence/EvidenceButton";

export function AnalogyList({ analogy, access }: { analogy: ModuleOf<"illustration">["analogy"]; access: ModuleAccess }) {
  if (!analogy.length) return null;
  return (
    <ul aria-label={ANALOGY_LABEL} className="space-y-1">
      {analogy.map((match, index) => (
        <li key={index} className="flex items-center justify-between gap-2 text-sm text-ink-2">
          <span className="min-w-0 [overflow-wrap:anywhere]"><span className="font-medium text-ink">{match.element}</span> → {match.concept}</span>
          <EvidenceButton label={match.element} unitIds={match.unitIds} access={access} />
        </li>
      ))}
    </ul>
  );
}
