import type { FlowEdgeData, FlowNodeData } from "./experienceContract";

export type PlacedNode = { node: FlowNodeData; level: number; column: number; columns: number };

function spread(levels: Map<string, number>, edges: FlowEdgeData[], start: string[]) {
  const queue = [...start];
  for (let index = 0; index < queue.length; index += 1) {
    const from = queue[index]!;
    for (const edge of edges) {
      if (edge.from !== from || levels.has(edge.to)) continue;
      levels.set(edge.to, levels.get(from)! + 1);
      queue.push(edge.to);
    }
  }
}

export function flowLevels(nodes: FlowNodeData[], edges: FlowEdgeData[]) {
  const targets = new Set(edges.map((edge) => edge.to));
  const roots = nodes.filter((node) => !targets.has(node.id)).map((node) => node.id);
  const levels = new Map(roots.map((id) => [id, 0]));
  spread(levels, edges, roots);
  for (const node of nodes) {
    if (levels.has(node.id)) continue;
    levels.set(node.id, 0);
    spread(levels, edges, [node.id]);
  }
  return levels;
}

export function flowLayout(nodes: FlowNodeData[], edges: FlowEdgeData[]): PlacedNode[][] {
  const levels = flowLevels(nodes, edges);
  const depth = Math.max(...levels.values()) + 1;
  return Array.from({ length: depth }, (_value, level) => {
    const row = nodes.filter((node) => levels.get(node.id) === level);
    return row.map((node, column) => ({ node, level, column, columns: row.length }));
  }).filter((row) => row.length > 0);
}
