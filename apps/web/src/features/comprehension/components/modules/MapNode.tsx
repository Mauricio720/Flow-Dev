import { cn } from "@/lib/utils";
import { RESULT_MARK } from "../../interactiveCopy";
import type { PlacedNode } from "../../mapLayout";
import type { Emphasis } from "../../mapSelection";
import { SENSE_CLASS } from "../../senseTokens";

const EMPHASIS_CLASS: Record<Emphasis, string> = { idle: "border", selected: "border-[3px] font-semibold", linked: "border-2 font-medium", dimmed: "border border-dashed border-ink-3 bg-ground text-ink-2" };

type Props = { placed: PlacedNode; emphasis: Emphasis; result: boolean; onSelect: () => void };

export function MapNode({ placed, emphasis, result, onSelect }: Props) {
  const sense = SENSE_CLASS[placed.node.sense];
  return (
    <button
      type="button"
      aria-pressed={emphasis === "selected"}
      data-emphasis={emphasis}
      data-result={result || undefined}
      onClick={onSelect}
      style={{ left: placed.x, top: placed.y, width: placed.width, height: placed.height }}
      className={cn("absolute flex flex-col items-center justify-center rounded-md px-2 text-center text-[13px] leading-tight transition-[border-width] duration-200 motion-reduce:transition-none", emphasis === "dimmed" ? "border-ink-3 bg-ground text-ink-2" : cn(sense.stroke, sense.ink, sense.wash), EMPHASIS_CLASS[emphasis], result && "outline-2 outline-offset-2 outline-ink")}
    >
      <span className="line-clamp-2 [overflow-wrap:anywhere]">{placed.node.label}</span>
      {result ? <span className="text-[11px] font-semibold text-ink">✓ {RESULT_MARK}</span> : null}
    </button>
  );
}
