import type { UnitV2 } from "@flow-dev/api";
import { cn } from "@/lib/utils";
import { STATE_LABEL, type UnitState } from "../../moduleCopy";
import { SENSE_CLASS } from "../../senseTokens";

const STATE_SENSE: Record<UnitState, keyof typeof SENSE_CLASS> = { planned: "structure", done: "behavior", passed: "behavior", failed: "constraint", not_run: "attention", unknown: "source" };

export function StateBadge({ unit }: { unit: UnitV2 | undefined }) {
  const state = unit?.state ?? "unknown";
  const sense = SENSE_CLASS[STATE_SENSE[state]];
  return (
    <span className="mr-1 inline-flex flex-wrap items-center gap-1">
      <span className={cn("rounded-full border px-2 text-xs font-medium", sense.stroke, sense.ink, sense.wash)}>{STATE_LABEL[state]}</span>
      {unit?.severity ? <span className="rounded-full border border-line px-2 text-xs text-ink-2">{unit.severity}</span> : null}
    </span>
  );
}
