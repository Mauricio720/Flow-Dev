import { cn } from "@/lib/utils";
import { placeMap } from "../../mapLayout";
import { nodeEmphasis, selectedEdges, type Selection } from "../../mapSelection";
import type { ModuleOf } from "../../moduleContract";
import { SENSE_CLASS } from "../../senseTokens";
import { MapConnectors } from "./MapConnectors";
import { MapNode } from "./MapNode";
import { SenseLegend } from "./SenseLegend";

type Props = { module: ModuleOf<"map">; scale: number; selection: Selection; results: string[]; onSelect: (selection: Selection) => void };

export function MapDrawing({ module, scale, selection, results, onSelect }: Props) {
  const layout = placeMap(module);
  return (
    <div className="space-y-2 overflow-x-auto rounded-md border border-line bg-ground p-3">
      <SenseLegend senses={[...module.regions.map((region) => region.sense), ...module.nodes.map((node) => node.sense)]} />
      <div className="relative mx-auto" style={{ width: layout.width, height: layout.height, zoom: scale }}>
        {layout.regions.map((region) => (
          <div key={region.id} style={{ left: region.x, top: region.y, width: region.width, height: region.height }} className={cn("absolute rounded-lg border bg-surface", SENSE_CLASS[region.sense].stroke)}>
            <p className={cn("truncate px-3 pt-2 text-xs font-semibold", SENSE_CLASS[region.sense].ink)}>{region.label}</p>
          </div>
        ))}
        <MapConnectors edges={layout.edges} selected={selectedEdges(module, selection)} width={layout.width} height={layout.height} />
        {layout.nodes.map((placed) => <MapNode key={placed.node.id} placed={placed} emphasis={nodeEmphasis(module, selection, placed.node.id)} result={results.includes(placed.node.id)} onSelect={() => onSelect({ kind: "node", id: placed.node.id })} />)}
      </div>
    </div>
  );
}
