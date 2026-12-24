import { FAILURE_TEXT, GENERATING, QUEUED_DETAIL, RUNNING_DETAIL, stalledText } from "../comprehensionCopy";
import type { RequestView } from "../comprehensionModel";

export function RequestNotice({ request }: { request: RequestView | null }) {
  if (!request) return null;
  if (request.state === "failed") return request.reason ? <p role="alert" className="text-sm text-destructive">{FAILURE_TEXT[request.reason]}</p> : null;
  if (request.state !== "queued" && request.state !== "running") return null;
  return (
    <div role="status" className="space-y-1">
      <p className="text-sm font-semibold text-ink">{GENERATING}</p>
      <p className="text-xs text-ink-2">{request.state === "queued" ? QUEUED_DETAIL : RUNNING_DETAIL}</p>
      {request.stalledMachine ? <p className="text-sm text-ink-2">{stalledText(request.stalledMachine)}</p> : null}
    </div>
  );
}
