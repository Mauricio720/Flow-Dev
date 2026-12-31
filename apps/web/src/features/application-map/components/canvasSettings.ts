import type { EdgeTypes, NodeTypes } from "@xyflow/react";
import { ConnectionLine } from "./ConnectionLine";
import { EntityFigure } from "./EntityFigure";
import { OutsideFigure } from "./OutsideFigure";

const nodeTypes: NodeTypes = { entity: EntityFigure, outside: OutsideFigure };
const edgeTypes: EdgeTypes = { connection: ConnectionLine };
export const FIT_OPTIONS = { maxZoom: 1, padding: "10%" as const };

export const canvasSettings = {
  nodeTypes,
  edgeTypes,
  nodesConnectable: false,
  deleteKeyCode: null,
  multiSelectionKeyCode: null,
  selectionKeyCode: null,
  zoomOnDoubleClick: false,
  fitView: true,
  fitViewOptions: FIT_OPTIONS,
  minZoom: 0.2,
  maxZoom: 2,
};
