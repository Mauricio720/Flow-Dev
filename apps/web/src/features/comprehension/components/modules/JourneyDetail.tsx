import { FLOW_BRANCHES, FLOW_INPUTS, FLOW_NONE, FLOW_OUTPUTS, flowBranchText } from "../../experienceCopy";
import type { ModuleAccess, ModuleOf } from "../../moduleContract";
import { EvidenceButton } from "../evidence/EvidenceButton";
import type { Step } from "./JourneyStep";
import { SENSE_LABEL } from "../../senseTokens";

type Props = { module: ModuleOf<"journey">; step: Step; access: ModuleAccess };

function DetailList({ label, items }: { label: string; items: string[] }) {
  return (
    <div>
      <p className="text-xs text-ink-3">{label}</p>
      {items.length ? <ul aria-label={label} className="text-sm text-ink-2">{items.map((item, index) => <li key={index} className="[overflow-wrap:anywhere]">{item}</li>)}</ul> : <p className="text-sm text-ink-2">{FLOW_NONE}</p>}
    </div>
  );
}

export function JourneyDetail({ module, step, access }: Props) {
  const labelOf = (id: string) => module.steps.find((item) => item.id === id)?.label ?? id;
  const branches = module.edges.filter((edge) => edge.from === step.id).map((edge) => flowBranchText(edge.label, labelOf(edge.to)));
  return (
    <div className="@container space-y-3">
      <p className="flex items-center gap-2 text-sm font-semibold text-ink">{step.label}<span className="text-xs font-normal text-ink-2">{SENSE_LABEL[step.sense]}</span><EvidenceButton label={step.label} unitIds={step.unitIds} access={access} /></p>
      <p className="max-w-[65ch] text-sm text-ink-2 [overflow-wrap:anywhere]">{step.detail}</p>
      <div className="grid gap-3 @lg:grid-cols-3">
        <DetailList label={FLOW_INPUTS} items={step.inputs} />
        <DetailList label={FLOW_OUTPUTS} items={step.outputs} />
        <DetailList label={FLOW_BRANCHES} items={branches} />
      </div>
    </div>
  );
}
