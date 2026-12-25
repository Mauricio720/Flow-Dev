import { FAILURE_TEXT, GENERATING, QUEUED_DETAIL, RUNNING_DETAIL, STAGE_FAILURE_PREFIX, STAGE_TEXT, stalledText } from "../comprehensionCopy";
import type { RequestView } from "../comprehensionModel";

function failureText({ reason, stage }: RequestView) {
  if (!reason) return null;
  return stage ? `${STAGE_FAILURE_PREFIX[stage]} ${FAILURE_TEXT[reason]}` : FAILURE_TEXT[reason];
}

function progressText({ state, stage }: RequestView) {
  if (state === "queued") return QUEUED_DETAIL;
  return stage ? STAGE_TEXT[stage] : RUNNING_DETAIL;
}

export function RequestNotice({ request }: { request: RequestView | null }) {
  if (!request) return null;
  if (request.state === "failed") return request.reason ? <p role="alert" className="text-sm text-destructive">{failureText(request)}</p> : null;
  if (request.state !== "queued" && request.state !== "running") return null;
  return (
    <div role="status" className="space-y-1">
      <p className="text-sm font-semibold text-ink">{GENERATING}</p>
      <p className="text-xs text-ink-2">{progressText(request)}</p>
      {request.stalledMachine ? <p className="text-sm text-ink-2">{stalledText(request.stalledMachine)}</p> : null}
    </div>
  );
}
