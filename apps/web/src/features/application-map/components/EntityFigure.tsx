import type { NodeProps } from "@xyflow/react";
import { useContext } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { FigureNode } from "../flowAdapter";
import { ENTITY_STATE_LABELS, ENTITY_TYPE_LABELS, OPEN_ENTITY } from "../flowLabels";
import { CanvasContext } from "./CanvasContext";
import { FigureHandles } from "./FigureHandles";
import { FIGURE_ICONS, FIGURE_SHAPES } from "./figureLooks";

export function EntityFigure({ data: { entity }, selected }: NodeProps<FigureNode>) {
  const { openLevel } = useContext(CanvasContext);
  const Icon = FIGURE_ICONS[entity.type];
  return (
    <div data-figure={entity.type} className={cn("flex size-full flex-col justify-center gap-0.5 border bg-raised px-5 py-2 text-left", FIGURE_SHAPES[entity.type], selected ? "border-project ring-2 ring-project" : "border-ink-3")}>
      <p className="flex items-center gap-1.5 text-xs text-ink-3"><Icon size={14} />{ENTITY_TYPE_LABELS[entity.type]}</p>
      <p title={entity.name} className="truncate text-sm font-semibold text-ink">{entity.name}</p>
      <p title={entity.technology ?? undefined} className="h-4 truncate font-mono text-xs text-ink-2">{entity.technology}</p>
      <div className="flex items-center justify-between gap-2">
        <span className="truncate text-xs text-ink-2">{ENTITY_STATE_LABELS[entity.state]}</span>
        <Button variant="outline" size="sm" aria-label={`${OPEN_ENTITY} ${entity.name}`} className="nodrag nopan nokey h-7" onClick={(event) => { event.stopPropagation(); openLevel(entity.id); }}>{OPEN_ENTITY}</Button>
      </div>
      <FigureHandles />
    </div>
  );
}
