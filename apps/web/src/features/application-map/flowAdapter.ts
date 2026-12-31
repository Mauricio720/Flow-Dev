import type { Node } from "@xyflow/react";
import { figureName } from "./flowLabels";
import type { MapEntity, MapSelection, MapView } from "./mapContract";
import type { LevelProjection } from "./mapProjection";

export const FIGURE_WIDTH = 240;
export const FIGURE_HEIGHT = 128;
const FIGURE_GAP = 60;
const FALLBACK_STEP = FIGURE_WIDTH + FIGURE_GAP;

export type FigureData = { entity: MapEntity };
export type FigureNode = Node<FigureData, "entity" | "outside">;
type Point = { x: number; y: number };
export type NodesInput = { map: MapView; level: LevelProjection; selected: MapSelection; moved: Map<string, Point> };

export function flowNodes({ map, level, selected, moved }: NodesInput): FigureNode[] {
  const saved = new Map(map.positions.map((position) => [position.entityId, position]));
  const figures = level.figures.map((entity, index) => {
    const position = moved.get(entity.id) ?? saved.get(entity.id) ?? { x: index * FALLBACK_STEP, y: 0 };
    return { ...baseNode(entity, position), type: "entity" as const, selected: selected?.kind === "entity" && selected.id === entity.id };
  });
  return [...figures, ...outsideNodes(level.outsiders, figures.map((node) => node.position))];
}

function baseNode(entity: MapEntity, position: Point) {
  return { id: entity.id, position: { x: position.x, y: position.y }, data: { entity }, width: FIGURE_WIDTH, height: FIGURE_HEIGHT, ariaLabel: figureName(entity) };
}

function outsideNodes(outsiders: MapEntity[], taken: Point[]): FigureNode[] {
  const left = Math.min(0, ...taken.map((point) => point.x)) - FALLBACK_STEP - FIGURE_GAP;
  const top = taken.length ? Math.min(...taken.map((point) => point.y)) : 0;
  return outsiders.map((entity, index) => {
    const position = { x: left, y: top + index * (FIGURE_HEIGHT + FIGURE_GAP) };
    return { ...baseNode(entity, position), type: "outside" as const, draggable: false, selectable: false, focusable: false };
  });
}
