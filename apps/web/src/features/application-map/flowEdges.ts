import { MarkerType, type Edge } from "@xyflow/react";
import { lineName } from "./flowLabels";
import type { FigureNode } from "./flowAdapter";
import type { MapSelection, MapView } from "./mapContract";
import type { MapLine } from "./mapProjection";

export type LineData = { line: MapLine; label: string };
export type LineEdge = Edge<LineData, "connection">;
export type EdgesInput = { map: MapView; lines: MapLine[]; nodes: FigureNode[]; selected: MapSelection };

const ARROW = { type: MarkerType.ArrowClosed, width: 18, height: 18 };

export function flowEdges({ map, lines, nodes, selected }: EdgesInput): LineEdge[] {
  const byId = new Map(nodes.map((node) => [node.id, node]));
  return lines.flatMap((line) => {
    const source = byId.get(line.sourceId);
    const target = byId.get(line.targetId);
    if (!source || !target) return [];
    const connections = map.connections.filter((connection) => line.connectionIds.includes(connection.id));
    const name = lineName({ source: source.data.entity.name, target: target.data.entity.name, bothWays: line.bothWays, connections });
    return [{ id: line.id, type: "connection" as const, source: line.sourceId, target: line.targetId, ...sides(source, target), ariaLabel: name, data: { line, label: name }, selected: isSelected(line, selected), markerEnd: ARROW, markerStart: line.bothWays ? ARROW : undefined }];
  });
}

function sides(source: FigureNode, target: FigureNode) {
  const dx = target.position.x - source.position.x;
  const dy = target.position.y - source.position.y;
  if (Math.abs(dx) >= Math.abs(dy)) return dx >= 0 ? { sourceHandle: "right", targetHandle: "left" } : { sourceHandle: "left", targetHandle: "right" };
  return dy >= 0 ? { sourceHandle: "bottom", targetHandle: "top" } : { sourceHandle: "top", targetHandle: "bottom" };
}

function isSelected(line: MapLine, selected: MapSelection) {
  if (selected?.kind === "connection") return line.connectionIds.includes(selected.id);
  return selected?.kind === "line" && selected.connectionIds.join() === line.connectionIds.join();
}

export function lineSelection(line: MapLine): MapSelection {
  const [first, ...others] = line.connectionIds;
  return others.length ? { kind: "line", connectionIds: line.connectionIds } : { kind: "connection", id: first! };
}
