import { Button } from "@/components/ui/button";
import type { MapTarget } from "../mapReconciliationClient";
import { MAP_CONCLUDE, MAP_TARGET_PREPARING, pendingTargetsText } from "../mapReconciliationCopy";

type Props = { targets: MapTarget[]; busy: boolean; onConclude: () => void };

export function MapReconciliationConclude({ targets, busy, onConclude }: Props) {
  const undecided = targets.filter((target) => !target.proposal?.decision).length;
  const preparing = targets.some((target) => target.preparing);
  const blocked = undecided > 0 || preparing;
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button type="button" size="sm" disabled={busy || blocked} onClick={onConclude}>{MAP_CONCLUDE}</Button>
      {undecided > 0 && <p className="text-sm text-ink-2">{pendingTargetsText(undecided)}</p>}
      {!undecided && preparing && <p className="text-sm text-ink-2">{MAP_TARGET_PREPARING}</p>}
    </div>
  );
}
