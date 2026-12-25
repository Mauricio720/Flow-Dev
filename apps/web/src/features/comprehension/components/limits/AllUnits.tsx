import type { ExperienceReportV2, UnitV2 } from "@flow-dev/api";
import { ALL_UNITS_LABEL, OUTSIDE_MARK, outsideText } from "../../limitsCopy";
import type { ModuleAccess } from "../../moduleContract";
import { EvidenceUnit, type EvidenceLocation } from "../evidence/EvidenceUnit";

type Props = {
  units: UnitV2[];
  cited: Set<string>;
  partial: boolean;
  access: ModuleAccess;
  locations: ExperienceReportV2["locations"];
  onViewSource: (location: EvidenceLocation) => void;
};

export function AllUnits({ units, cited, partial, access, locations, onViewSource }: Props) {
  if (!units.length) return null;
  const outside = partial ? [] : units.filter((unit) => !cited.has(unit.id));
  const ordered = [...outside, ...units.filter((unit) => !outside.includes(unit))];
  return (
    <details open={partial} className="max-w-3xl space-y-3">
      <summary className="cursor-pointer"><h2 className="inline text-[17px] font-semibold text-ink">{ALL_UNITS_LABEL}</h2></summary>
      {outside.length ? <p className="pt-2 text-sm font-medium text-ink">{outsideText(outside.length)}</p> : null}
      <ul aria-label={ALL_UNITS_LABEL} className="space-y-2 pt-2">
        {ordered.map((unit) => (
          <EvidenceUnit key={unit.id} unit={unit} note={outside.includes(unit) ? OUTSIDE_MARK : undefined} doubtful={access.doubtfulForce.has(unit.id)} locations={locations[unit.id] ?? []} onViewSource={onViewSource} />
        ))}
      </ul>
    </details>
  );
}
