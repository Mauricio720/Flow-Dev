import { Button } from "@/components/ui/button";
import { MAP_FAILED, MAP_STALE, RETRY } from "../mapCopy";

export function MapFailure({ stale, onRetry }: { stale: boolean; onRetry: () => void }) {
  return (
    <div role="alert" className={stale ? "flex flex-wrap items-center gap-3 border-b border-line bg-state-error-wash px-4 py-2" : "m-auto space-y-3 p-6 text-center"}>
      <p className="text-sm text-state-error-ink">{stale ? MAP_STALE : MAP_FAILED}</p>
      <Button type="button" variant="outline" size="sm" onClick={onRetry}>{RETRY}</Button>
    </div>
  );
}
