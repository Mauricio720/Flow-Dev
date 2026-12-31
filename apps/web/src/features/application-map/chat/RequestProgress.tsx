import { Button } from "@/components/ui/button";
import type { MapActiveRequest } from "../mapContract";
import { CANCEL, QUEUED, RUNNING, runningOn, stalledOn } from "./chatCopy";

type Props = { request: MapActiveRequest; busy: boolean; onCancel: (requestId: string) => void };

export function RequestProgress({ request, busy, onCancel }: Props) {
  return (
    <div className="space-y-1.5 rounded-lg border border-line bg-surface px-3 py-2">
      <div className="flex items-center justify-between gap-2">
        <p role="status" className="flex items-center gap-2 text-sm font-semibold text-ink">
          <span aria-hidden="true" className="size-2 animate-pulse rounded-full bg-project motion-reduce:animate-none" />
          {request.state === "queued" ? QUEUED : RUNNING}
        </p>
        <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => onCancel(request.id)}>{CANCEL}</Button>
      </div>
      {request.machine ? <p className="text-xs text-ink-2">{runningOn(request.machine)}</p> : null}
      {request.stalledMachine ? <p className="text-sm text-state-attention-ink">{stalledOn(request.stalledMachine)}</p> : null}
    </div>
  );
}
