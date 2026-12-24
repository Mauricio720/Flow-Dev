import type { FlowEdgeData } from "../experienceContract";
import type { PlacedNode } from "../flowLayout";

export const FLOW_ROW_HEIGHT = 96;
export const FLOW_NODE_HEIGHT = 48;
const GAP = FLOW_ROW_HEIGHT - FLOW_NODE_HEIGHT;
const BACK_EDGE_X = 99.5;

const centerX = (placed: PlacedNode) => ((placed.column + 0.5) / placed.columns) * 100;
const top = (placed: PlacedNode) => placed.level * FLOW_ROW_HEIGHT;

function path(from: PlacedNode, to: PlacedNode) {
  if (to.level <= from.level) return `M ${centerX(from)} ${top(from) + FLOW_NODE_HEIGHT} v ${GAP / 4} H ${BACK_EDGE_X} V ${top(to) - GAP / 4} H ${centerX(to)} v ${GAP / 4}`;
  return `M ${centerX(from)} ${top(from) + FLOW_NODE_HEIGHT} V ${top(to) - GAP / 2} H ${centerX(to)} V ${top(to)}`;
}

export function FlowConnectors({ placed, edges }: { placed: PlacedNode[]; edges: FlowEdgeData[] }) {
  const byId = new Map(placed.map((item) => [item.node.id, item]));
  const height = Math.max(...placed.map(top)) + FLOW_ROW_HEIGHT;
  return (
    <svg aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full overflow-visible text-ink-3" viewBox={`0 0 100 ${height}`} preserveAspectRatio="none">
      {edges.map((edge, index) => {
        const from = byId.get(edge.from);
        const to = byId.get(edge.to);
        if (!from || !to) return null;
        return <path key={index} d={path(from, to)} fill="none" stroke="currentColor" strokeWidth={1.5} strokeDasharray={to.level <= from.level ? "4 3" : undefined} vectorEffect="non-scaling-stroke" />;
      })}
    </svg>
  );
}
