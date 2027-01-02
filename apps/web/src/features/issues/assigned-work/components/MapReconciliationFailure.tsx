import { Button } from "@/components/ui/button";
import { MAP_FAILURE_HINT, MAP_RETRY } from "../mapReconciliationCopy";

type Props = { reason: string | null; canDecide: boolean; busy: boolean; onRetry: () => void };

export function MapReconciliationFailure({ reason, canDecide, busy, onRetry }: Props) {
  return (
    <div className="space-y-2">
      {reason && <p className="text-sm break-words text-destructive">{reason}</p>}
      {canDecide && <p className="text-sm text-ink-2">{MAP_FAILURE_HINT}</p>}
      {canDecide && <Button type="button" size="sm" variant="outline" disabled={busy} onClick={onRetry}>{MAP_RETRY}</Button>}
    </div>
  );
}
