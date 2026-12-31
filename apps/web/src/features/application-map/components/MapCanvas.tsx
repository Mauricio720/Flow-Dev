"use client";

import "@xyflow/react/style.css";
import { Background, ConnectionMode, ReactFlow } from "@xyflow/react";
import type { ReactNode } from "react";
import { lineSelection } from "../flowEdges";
import { CANVAS_LABEL, canvasAriaLabels } from "../flowLabels";
import type { MapSelection, MapView } from "../mapContract";
import { EMPTY_LEVEL, EMPTY_MAP } from "../mapCopy";
import type { MapLine } from "../mapProjection";
import { selectFigures, selectLines } from "../hooks/useCanvasChanges";
import type { FigureMoves } from "../hooks/useFigureMoves";
import { useLevelGraph } from "../hooks/useLevelGraph";
import { CanvasContext, type CanvasActions } from "./CanvasContext";
import { CanvasControls } from "./CanvasControls";
import { CanvasNotices } from "./CanvasNotices";
import { canvasSettings } from "./canvasSettings";

export type MapCanvasProps = { map: MapView; levelId: string | null; selected: MapSelection; actions: Omit<CanvasActions, "pick">; moves: FigureMoves; start?: ReactNode };

export function MapCanvas(props: MapCanvasProps) {
  return <LevelCanvas key={props.levelId ?? "root"} {...props} />;
}

function LevelCanvas({ map, levelId, selected, actions, moves, start }: MapCanvasProps) {
  const { level, nodes, edges, applyChanges } = useLevelGraph({ map, levelId, selected, moves });
  const emptyCopy = levelId === null ? start ?? EMPTY_MAP : EMPTY_LEVEL;
  const context = { ...actions, pick: (line: MapLine) => actions.select(lineSelection(line)) };
  const readOnly = map.readOnlyReason !== null;
  return (
    <CanvasContext value={context}>
      <ReactFlow
        {...canvasSettings}
        nodes={nodes}
        edges={edges}
        aria-label={CANVAS_LABEL}
        ariaLabelConfig={canvasAriaLabels(readOnly)}
        nodesDraggable={!readOnly}
        connectionMode={ConnectionMode.Loose}
        onNodesChange={(changes) => { applyChanges(changes); selectFigures(changes, actions.select); moves.follow(changes); }}
        onNodeDragStart={moves.hold}
        onNodeDragStop={(_, __, dragged) => moves.drop(dragged)}
        onEdgesChange={(changes) => selectLines(changes, edges, actions.select)}
        onNodeDoubleClick={(_, node) => { if (node.type === "entity") actions.openLevel(node.id); }}
      >
        <Background gap={24} />
        <CanvasControls />
        <CanvasNotices failure={moves.failure} empty={level.figures.length ? null : emptyCopy} />
      </ReactFlow>
    </CanvasContext>
  );
}
