import { cn } from "@/lib/utils";
import type { PlacedNode } from "../../flowLayout";
import type { ModuleOf } from "../../moduleContract";
import { SENSE_CLASS } from "../../senseTokens";
import { FLOW_NODE_HEIGHT } from "../FlowConnectors";

export type Step = ModuleOf<"journey">["steps"][number];

type Props = { placed: PlacedNode<Step>; selected: boolean; inScenario: boolean | null; onSelect: () => void };

export function JourneyStep({ placed, selected, inScenario, onSelect }: Props) {
  const sense = SENSE_CLASS[placed.node.sense];
  return (
    <li className="flex min-w-0 flex-1 justify-center px-1">
      <button
        type="button"
        aria-pressed={selected}
        data-scenario={inScenario === null ? undefined : inScenario ? "in" : "out"}
        onClick={onSelect}
        style={{ height: FLOW_NODE_HEIGHT }}
        className={cn("relative line-clamp-2 w-full max-w-56 rounded-md border px-2 text-[13px] leading-tight [overflow-wrap:anywhere]", inScenario === false ? "border-dashed border-ink-3 bg-ground text-ink-2" : cn(sense.stroke, sense.ink, sense.wash), inScenario && "border-2 font-semibold", selected && "border-[3px] font-semibold")}
      >
        {placed.node.label}
      </button>
    </li>
  );
}
