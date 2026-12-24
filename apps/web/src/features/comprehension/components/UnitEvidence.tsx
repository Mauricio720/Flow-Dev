import { Button } from "@/components/ui/button";
import type { OpenSource, Unit } from "../experienceContract";
import { BASIS_LABEL, CONDITIONS_LABEL, EXCEPTIONS_LABEL, FORCE_LABEL, UNITS_LABEL, VIEW_SOURCE } from "../experienceCopy";

const BASES_WITHOUT_EVIDENCE: Unit["basis"][] = ["hypothetical", "undefined"];

function Qualifiers({ label, items }: { label: string; items: string[] }) {
  if (!items.length) return null;
  return <p className="text-xs text-ink-2">{label}: {items.join("; ")}</p>;
}

function EvidenceButtons({ unit, onOpenSource }: { unit: Unit; onOpenSource: OpenSource }) {
  if (BASES_WITHOUT_EVIDENCE.includes(unit.basis)) return null;
  return (
    <div className="flex flex-wrap gap-1">
      {unit.evidence.map((evidence, index) => (
        <Button key={`${evidence.path}-${index}`} type="button" variant="ghost" size="sm" onClick={() => onOpenSource(unit.id, index)}>
          {unit.evidence.length > 1 ? `${VIEW_SOURCE} (${index + 1})` : VIEW_SOURCE}
        </Button>
      ))}
    </div>
  );
}

function UnitItem({ unit, onOpenSource }: { unit: Unit; onOpenSource: OpenSource }) {
  return (
    <li className="space-y-1 rounded-md border border-line bg-surface p-3 text-sm">
      <p className="text-ink [overflow-wrap:anywhere]">{unit.statement}</p>
      <p className="flex flex-wrap gap-2 text-xs text-ink-3">
        <span>{BASIS_LABEL[unit.basis]}</span>
        {unit.force ? <span className="font-semibold text-ink-2">{FORCE_LABEL[unit.force]}</span> : null}
      </p>
      <Qualifiers label={CONDITIONS_LABEL} items={unit.conditions} />
      <Qualifiers label={EXCEPTIONS_LABEL} items={unit.exceptions} />
      <EvidenceButtons unit={unit} onOpenSource={onOpenSource} />
    </li>
  );
}

export function UnitEvidence({ units, onOpenSource }: { units: Unit[]; onOpenSource: OpenSource }) {
  if (!units.length) return null;
  return <ul aria-label={UNITS_LABEL} className="space-y-2">{units.map((unit) => <UnitItem key={unit.id} unit={unit} onOpenSource={onOpenSource} />)}</ul>;
}
