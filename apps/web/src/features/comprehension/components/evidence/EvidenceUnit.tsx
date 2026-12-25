import type { ExperienceReportV2, UnitV2 } from "@flow-dev/api";
import { Button } from "@/components/ui/button";
import { BASIS_LABEL, CONDITIONS_LABEL, EXCEPTIONS_LABEL, FORCE_LABEL, VIEW_SOURCE } from "../../experienceCopy";
import { DOUBTFUL_FORCE, SEVERITY_LABEL, SITUATION_LABEL, STATE_LABEL } from "../../moduleCopy";

export type EvidenceLocation = ExperienceReportV2["locations"][string][number];

type Props = { unit: UnitV2; doubtful: boolean; locations: EvidenceLocation[]; note?: string; onViewSource: (location: EvidenceLocation) => void };

function qualifiers(unit: UnitV2) {
  return [
    ...(unit.state ? [`${SITUATION_LABEL}: ${STATE_LABEL[unit.state]}`] : []),
    ...(unit.severity ? [`${SEVERITY_LABEL}: ${unit.severity}`] : []),
    ...(unit.conditions.length ? [`${CONDITIONS_LABEL}: ${unit.conditions.join("; ")}`] : []),
    ...(unit.exceptions.length ? [`${EXCEPTIONS_LABEL}: ${unit.exceptions.join("; ")}`] : []),
  ];
}

export function EvidenceUnit({ unit, doubtful, locations, note, onViewSource }: Props) {
  const shown = unit.basis === "hypothetical" || unit.basis === "undefined" ? [] : locations;
  return (
    <li className="space-y-1 rounded-md border border-line bg-surface p-3 text-sm">
      <p className="text-ink [overflow-wrap:anywhere]">{unit.statement}</p>
      <p className="flex flex-wrap gap-2 text-xs text-ink-3">
        <span>{BASIS_LABEL[unit.basis]}</span>
        {note ? <span className="rounded-full border border-line px-2">{note}</span> : null}
        {unit.force ? <span className="font-semibold text-ink-2">{FORCE_LABEL[unit.force]}</span> : null}
        {doubtful ? <span className="font-semibold text-sense-attention-ink">{DOUBTFUL_FORCE}</span> : null}
      </p>
      {qualifiers(unit).map((text) => <p key={text} className="text-xs text-ink-2 [overflow-wrap:anywhere]">{text}</p>)}
      <div className="flex flex-wrap gap-1">
        {shown.map((location, index) => <Button key={index} type="button" variant="ghost" size="sm" onClick={() => onViewSource(location)}>{shown.length > 1 ? `${VIEW_SOURCE} (${index + 1})` : VIEW_SOURCE}</Button>)}
      </div>
    </li>
  );
}
