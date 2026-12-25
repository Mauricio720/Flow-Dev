import { cn } from "@/lib/utils";
import { ACTION_LABEL, ACTOR_LABEL, CRITERIA_LABEL, EMPHASIZED, OBSERVABLE_LABEL, SCREEN_LABEL } from "../../interactiveCopy";
import type { ModuleAccess, ModuleOf } from "../../moduleContract";
import { unitsOf } from "../../unitLookup";
import { EvidenceButton } from "../evidence/EvidenceButton";

export type Frame = ModuleOf<"storyboard">["frames"][number];
type Element = Frame["elements"][number];

const ELEMENT_CLASS: Record<Element["kind"], string> = {
  heading: "text-[15px] font-semibold text-ink",
  text: "text-sm text-ink-2",
  field: "rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink-3",
  button: "w-fit rounded-lg border border-ink-3 px-4 py-2 text-sm font-medium text-ink",
  list: "border-l-4 border-line pl-3 text-sm text-ink-2",
  status: "w-fit rounded-full border border-line px-3 text-xs text-ink-2",
};

function Drawing({ elements }: { elements: Element[] }) {
  return (
    <div role="group" aria-label={SCREEN_LABEL} className="min-h-32 space-y-2 rounded-lg border border-dashed border-ink-3 bg-raised p-4">
      {elements.map((element, index) => (
        <p key={index} data-kind={element.kind} className={cn("[overflow-wrap:anywhere]", ELEMENT_CLASS[element.kind], element.emphasized && "border-2 border-sense-attention bg-sense-attention-wash px-2 text-sense-attention-ink")}>
          {element.label}{element.emphasized ? <span className="sr-only"> ({EMPHASIZED})</span> : null}
        </p>
      ))}
    </div>
  );
}

function Criteria({ unitIds, access }: { unitIds: string[]; access: ModuleAccess }) {
  return (
    <div className="space-y-1">
      <p className="text-xs text-ink-3">{CRITERIA_LABEL}</p>
      <ul aria-label={CRITERIA_LABEL} className="space-y-1">
        {unitsOf(access.unitsById, unitIds).map((unit) => <li key={unit.id} className="flex items-start justify-between gap-2 text-sm text-ink-2"><span className="max-w-[65ch] [overflow-wrap:anywhere]">{unit.statement}</span><EvidenceButton label={unit.statement} unitIds={[unit.id]} access={access} /></li>)}
      </ul>
    </div>
  );
}

export function StoryboardFrame({ frame, access }: { frame: Frame; access: ModuleAccess }) {
  const facts = [[ACTOR_LABEL, frame.actor], [ACTION_LABEL, frame.action], [OBSERVABLE_LABEL, frame.observable]] as const;
  return (
    <div className="space-y-3">
      <p className="flex items-center gap-2 text-sm font-semibold text-ink">{frame.title}<EvidenceButton label={frame.title} unitIds={frame.unitIds} access={access} /></p>
      <div className="grid gap-3 md:grid-cols-2">
        <Drawing elements={frame.elements} />
        <dl className="max-w-[65ch] space-y-2">
          {facts.map(([label, value]) => <div key={label}><dt className="text-xs text-ink-3">{label}</dt><dd className="max-w-[65ch] text-sm text-ink-2 [overflow-wrap:anywhere]">{value}</dd></div>)}
        </dl>
      </div>
      <Criteria unitIds={frame.criteriaUnitIds} access={access} />
    </div>
  );
}
