import { useId } from "react";
import { cn } from "@/lib/utils";
import type { PlacedEdge } from "../../mapEdges";

type Props = { edges: PlacedEdge[]; selected: Set<number>; width: number; height: number };

export function MapConnectors({ edges, selected, width, height }: Props) {
  const arrowId = useId();
  return (
    <svg aria-hidden="true" width={width} height={height} className="pointer-events-none absolute inset-0 text-ink-2">
      <defs>
        <marker id={arrowId} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto">
          <path d="M0 0 8 4 0 8Z" fill="currentColor" />
        </marker>
      </defs>
      {edges.map(({ edge, index, path }) => (
        <path
          key={index}
          d={path}
          fill="none"
          stroke="currentColor"
          markerEnd={`url(#${arrowId})`}
          data-emphasis={selected.size ? (selected.has(index) ? "linked" : "dimmed") : "idle"}
          strokeWidth={selected.has(index) ? 3 : 1.5}
          strokeDasharray={edge.conditional ? "5 4" : undefined}
          className={cn(selected.has(index) ? "text-ink" : selected.size && "text-ink-2")}
        />
      ))}
    </svg>
  );
}
