import type { PlacedNode, Rect } from "./mapLayout";
import type { ModuleOf } from "./moduleContract";

type Edge = ModuleOf<"map">["edges"][number];
export type PlacedEdge = { edge: Edge; index: number; path: string };

const center = (rect: Rect) => ({ x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 });

function border(from: Rect, to: Rect) {
  const start = center(from);
  const end = center(to);
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const scale = Math.min(from.width / 2 / Math.abs(dx || 1), from.height / 2 / Math.abs(dy || 1));
  return { x: start.x + dx * scale, y: start.y + dy * scale };
}

export function placeEdges(edges: Edge[], nodes: PlacedNode[]): PlacedEdge[] {
  const byId = new Map(nodes.map((placed) => [placed.node.id, placed]));
  return edges.flatMap((edge, index) => {
    const from = byId.get(edge.from);
    const to = byId.get(edge.to);
    if (!from || !to || from === to) return [];
    const start = border(from, to);
    const end = border(to, from);
    return [{ edge, index, path: `M ${start.x} ${start.y} L ${end.x} ${end.y}` }];
  });
}
