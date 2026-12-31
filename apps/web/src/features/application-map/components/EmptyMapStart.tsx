import { Button } from "@/components/ui/button";
import { BUILD_MAP, BUILD_MAP_HINT, EMPTY_MAP } from "../mapCopy";

export function EmptyMapStart({ disabled, onBuild }: { disabled: boolean; onBuild: () => void }) {
  return (
    <div className="nodrag nopan pointer-events-auto max-w-sm space-y-3 rounded-lg bg-ground px-4 py-3 text-center">
      <p className="text-sm text-ink-2">{EMPTY_MAP}</p>
      <Button type="button" disabled={disabled} onClick={onBuild}>{BUILD_MAP}</Button>
      <p className="text-xs text-ink-3">{BUILD_MAP_HINT}</p>
    </div>
  );
}
