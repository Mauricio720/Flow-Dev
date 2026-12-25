import { DocumentIcon } from "@/components/icons";
import type { ModuleAccess } from "../../moduleContract";
import { evidenceName } from "../../moduleCopy";
import { unitsOf } from "../../unitLookup";
import { BasisMark } from "./BasisMark";

export function EvidenceButton({ label, unitIds, access }: { label: string; unitIds: string[]; access: ModuleAccess }) {
  const units = unitsOf(access.unitsById, unitIds);
  if (!units.length) return null;
  const open = () => access.openEvidence(label, units.map((unit) => unit.id));
  return (
    <span className="inline-flex flex-wrap items-center gap-1 align-middle">
      <BasisMark units={units} />
      <button type="button" aria-label={evidenceName(label)} title={evidenceName(label)} onClick={open} className="grid size-8 shrink-0 place-items-center rounded-lg text-ink-3 hover:bg-accent hover:text-ink">
        <DocumentIcon />
      </button>
    </span>
  );
}
