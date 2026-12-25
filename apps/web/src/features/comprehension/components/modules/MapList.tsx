import { connectionText, NO_REGION_LABEL, RESULT_MARK } from "../../interactiveCopy";
import { nodeLabel } from "../../mapSelection";
import type { ModuleAccess, ModuleOf } from "../../moduleContract";
import { EvidenceButton } from "../evidence/EvidenceButton";
import { SENSE_LABEL } from "../../senseTokens";

type Props = { module: ModuleOf<"map">; results: string[]; access: ModuleAccess };
type NodeProps = Props & { node: Props["module"]["nodes"][number] };

function ListNode({ module, node, results, access }: NodeProps) {
  const connections = module.edges.filter((edge) => edge.from === node.id || edge.to === node.id);
  return (
    <li data-result={results.includes(node.id) || undefined} className="space-y-1 rounded-md border border-line p-3">
      <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-ink">
        {node.label}<span className="text-xs font-normal text-ink-2">{SENSE_LABEL[node.sense]}</span>
        {results.includes(node.id) ? <span className="text-xs">✓ {RESULT_MARK}</span> : null}
        <EvidenceButton label={node.label} unitIds={node.unitIds} access={access} />
      </p>
      <p className="text-sm text-ink-2 [overflow-wrap:anywhere]">{node.detail}</p>
      <ul className="text-xs text-ink-2">
        {connections.map((edge, index) => <li key={index}>{connectionText(nodeLabel(module, edge.from), nodeLabel(module, edge.to), edge.label, edge.conditional)}</li>)}
      </ul>
    </li>
  );
}

export function MapList(props: Props) {
  const { module } = props;
  const known = new Set(module.regions.map((region) => region.id));
  const groups = [...module.regions, { id: null, label: NO_REGION_LABEL }].map((region) => ({
    label: region.label,
    nodes: module.nodes.filter((node) => region.id ? node.regionId === region.id : !node.regionId || !known.has(node.regionId)),
  })).filter((group) => group.nodes.length > 0);
  return (
    <div className="space-y-3">
      {groups.map((group) => (
        <div key={group.label} className="space-y-2">
          <p className="text-xs font-semibold text-ink-3">{group.label}</p>
          <ul aria-label={group.label} className="space-y-2">{group.nodes.map((node) => <ListNode key={node.id} {...props} node={node} />)}</ul>
        </div>
      ))}
    </div>
  );
}
