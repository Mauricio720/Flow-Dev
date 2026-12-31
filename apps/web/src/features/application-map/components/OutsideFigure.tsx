import type { NodeProps } from "@xyflow/react";
import { useContext } from "react";
import { Button } from "@/components/ui/button";
import type { FigureNode } from "../flowAdapter";
import { ENTITY_TYPE_LABELS, GO_TO_LEVEL, OUTSIDE_LEVEL } from "../flowLabels";
import { CanvasContext } from "./CanvasContext";
import { FigureHandles } from "./FigureHandles";
import { FIGURE_ICONS } from "./figureLooks";

export function OutsideFigure({ data: { entity } }: NodeProps<FigureNode>) {
  const { goTo } = useContext(CanvasContext);
  const Icon = FIGURE_ICONS[entity.type];
  return (
    <div className="pointer-events-auto flex size-full flex-col justify-center gap-1 rounded-md border border-dashed border-ink-3 bg-surface px-4 py-2 text-left">
      <p className="text-xs text-ink-3">{OUTSIDE_LEVEL}</p>
      <p className="flex items-center gap-1.5 text-sm font-medium text-ink-2"><Icon size={14} /><span className="truncate">{entity.name}</span></p>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-ink-3">{ENTITY_TYPE_LABELS[entity.type]}</span>
        <Button variant="ghost" size="sm" aria-label={`${GO_TO_LEVEL} de ${entity.name}`} className="nodrag nopan nokey h-7" onClick={() => goTo(entity)}>{GO_TO_LEVEL}</Button>
      </div>
      <FigureHandles />
    </div>
  );
}
