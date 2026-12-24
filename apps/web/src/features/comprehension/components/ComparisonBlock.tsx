import { useId } from "react";
import type { ComparisonBlockData, EvidenceAccess, ScenarioData } from "../experienceContract";
import { VERDICT_LABEL } from "../experienceCopy";
import { unitsOf } from "../unitLookup";
import { AnnotatedCode } from "./AnnotatedCode";
import { UnitEvidence } from "./UnitEvidence";

function ScenarioColumn({ scenario, access }: { scenario: ScenarioData; access: EvidenceAccess }) {
  const titleId = useId();
  return (
    <article aria-labelledby={titleId} className="min-w-0 space-y-2 rounded-xl border border-line bg-raised p-4">
      <p className="text-xs font-semibold text-ink">{VERDICT_LABEL[scenario.verdict]}</p>
      <h4 id={titleId} className="text-sm font-semibold text-ink">{scenario.title}</h4>
      <p className="text-sm whitespace-pre-line text-ink-2">{scenario.body}</p>
      {scenario.code?.lines.length ? <AnnotatedCode code={scenario.code} /> : null}
      <UnitEvidence units={unitsOf(access.unitsById, scenario.unitIds)} onOpenSource={access.onOpenSource} />
    </article>
  );
}

export function ComparisonBlock({ block, access }: { block: ComparisonBlockData; access: EvidenceAccess }) {
  return <div className="grid gap-4 md:grid-cols-2">{block.scenarios.map((scenario, index) => <ScenarioColumn key={index} scenario={scenario} access={access} />)}</div>;
}
