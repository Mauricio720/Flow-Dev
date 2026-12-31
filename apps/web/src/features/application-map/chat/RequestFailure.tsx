import Link from "next/link";
import { Button } from "@/components/ui/button";
import { projectSettingsPath } from "@/lib/navigation/projectRoutes";
import type { MapRequestSummary } from "../mapContract";
import { OPEN_SETTINGS, RETRY } from "./chatCopy";
import { FAILURE_NOTICE, FINAL_REASONS, failureText } from "./failureCopy";

const SETTINGS_REASONS = ["model_unavailable", "usage_limit"];

type Props = { projectId: string; request: MapRequestSummary; disabled: boolean; onRetry: (requestId: string) => void };

export function RequestFailure({ projectId, request, disabled, onRetry }: Props) {
  return (
    <div className="space-y-2 rounded-lg border border-line bg-surface px-3 py-2">
      <p className="text-sm text-state-error-ink">{failureText(request.reason, request.provider)}</p>
      <p className="text-xs text-ink-3">{FAILURE_NOTICE}</p>
      <div className="flex flex-wrap items-center gap-3">
        {request.reason && FINAL_REASONS.includes(request.reason) ? null : <Button type="button" size="sm" variant="outline" disabled={disabled} onClick={() => onRetry(request.id)}>{RETRY}</Button>}
        {request.reason && SETTINGS_REASONS.includes(request.reason) ? <Link href={projectSettingsPath(projectId)} className="text-sm underline underline-offset-4">{OPEN_SETTINGS}</Link> : null}
      </div>
    </div>
  );
}
