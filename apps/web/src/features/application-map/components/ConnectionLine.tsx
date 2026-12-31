import { BaseEdge, EdgeLabelRenderer, getBezierPath, type EdgeProps } from "@xyflow/react";
import { useContext } from "react";
import { cn } from "@/lib/utils";
import type { LineEdge } from "../flowEdges";
import { CanvasContext } from "./CanvasContext";

export function ConnectionLine({ id, data, selected, markerEnd, markerStart, ...ends }: EdgeProps<LineEdge>) {
  const { pick } = useContext(CanvasContext);
  const [path, labelX, labelY] = getBezierPath(ends);
  if (!data) return null;
  const text = data.label.slice(data.label.lastIndexOf(": ") + 2);
  return (
    <>
      <BaseEdge id={id} path={path} markerEnd={markerEnd} markerStart={markerStart} style={selected ? { stroke: "var(--lane-project)", strokeWidth: 2.5 } : undefined} />
      <EdgeLabelRenderer>
        <button type="button" tabIndex={-1} aria-label={data.label} onClick={() => pick(data.line)} style={{ transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)` }} className={cn("nodrag nopan pointer-events-auto absolute rounded-full border bg-raised px-2 py-0.5 text-xs text-ink-2", selected ? "border-project" : "border-line")}>
          {data.line.bothWays ? `${text} ⇄` : text}
        </button>
      </EdgeLabelRenderer>
    </>
  );
}
