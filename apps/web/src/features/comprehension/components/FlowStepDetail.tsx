import type { EvidenceAccess, FlowBlockData, FlowNodeData } from "../experienceContract";
import { FLOW_BRANCHES, FLOW_INPUTS, FLOW_NONE, FLOW_OUTPUTS, flowBranchText } from "../experienceCopy";
import { unitsOf } from "../unitLookup";
import { UnitEvidence } from "./UnitEvidence";

type Props = { block: FlowBlockData; node: FlowNodeData; access: EvidenceAccess };

function DetailList({ label, items }: { label: string; items: string[] }) {
  return (
    <div>
      <p className="text-xs text-ink-3">{label}</p>
      {items.length ? <ul aria-label={label} className="text-sm text-ink-2">{items.map((item, index) => <li key={index}>{item}</li>)}</ul> : <p className="text-sm text-ink-2">{FLOW_NONE}</p>}
    </div>
  );
}

export function FlowStepDetail({ block, node, access }: Props) {
  const labelOf = (id: string) => block.nodes.find((item) => item.id === id)?.label ?? id;
  const branches = block.edges.filter((edge) => edge.from === node.id).map((edge) => flowBranchText(edge.label, labelOf(edge.to)));
  return (
    <div className="space-y-3">
      <p className="text-sm font-semibold text-ink">{node.label}</p>
      <p className="text-sm text-ink-2">{node.detail}</p>
      <div className="grid gap-3 sm:grid-cols-3">
        <DetailList label={FLOW_INPUTS} items={node.inputs} />
        <DetailList label={FLOW_OUTPUTS} items={node.outputs} />
        <DetailList label={FLOW_BRANCHES} items={branches} />
      </div>
      <UnitEvidence units={unitsOf(access.unitsById, node.unitIds)} onOpenSource={access.onOpenSource} />
    </div>
  );
}
