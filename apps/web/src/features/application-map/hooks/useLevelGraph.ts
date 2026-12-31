import { useMemo } from "react";
import { flowNodes } from "../flowAdapter";
import { flowEdges } from "../flowEdges";
import type { MapSelection, MapView } from "../mapContract";
import { projectLevel } from "../mapProjection";
import { useCanvasNodes } from "./useCanvasNodes";
import type { FigureMoves } from "./useFigureMoves";

type LevelGraphInput = { map: MapView; levelId: string | null; selected: MapSelection; moves: FigureMoves };

export function useLevelGraph({ map, levelId, selected, moves }: LevelGraphInput) {
  const level = useMemo(() => projectLevel(map, levelId), [map, levelId]);
  const { moved, held } = moves;
  const source = useMemo(() => flowNodes({ map, level, selected, moved }), [map, level, selected, moved]);
  const { nodes, applyChanges } = useCanvasNodes(source, held);
  const edges = useMemo(() => flowEdges({ map, lines: level.lines, nodes, selected }), [map, level, nodes, selected]);
  return { level, nodes, edges, applyChanges };
}
