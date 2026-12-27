"use client";

import { SESSION_CONSUMPTION_LABEL, SESSION_LIMITS_HEADING } from "../accountLimitsCopy";
import type { ExecutionSession } from "../executionContract";
import { useSessionLimits } from "../hooks/useSessionLimits";
import { LimitDetails } from "./LimitDetails";
import { SessionTokenUsage } from "./SessionTokenUsage";

type Props = { taskId: string; session: ExecutionSession };

export function SessionConsumption({ taskId, session }: Props) {
  const limits = useSessionLimits(taskId, session.id);
  return (
    <section aria-label={SESSION_CONSUMPTION_LABEL} className="flex shrink-0 flex-wrap items-center gap-x-6 gap-y-1.5 rounded-xl border border-line bg-surface px-3 py-2">
      <SessionTokenUsage session={session} />
      {limits && (
        <div role="group" aria-label={SESSION_LIMITS_HEADING} className="min-w-0 flex-1 basis-[26rem]">
          <LimitDetails state={limits} compact />
        </div>
      )}
    </section>
  );
}
