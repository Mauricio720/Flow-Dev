"use client";

import { usePlanView } from "../hooks/usePlanView";
import { sessionPauseNotice } from "../planRunModel";
import type { TerminalScope } from "../terminalContract";

type Props = { scope: TerminalScope; sessionId: string };

export function PlanRunPauseNotice({ scope, sessionId }: Props) {
  const { view } = usePlanView(scope, true);
  const notice = sessionPauseNotice(view, sessionId);
  if (!notice) return null;
  return <p role="status" className="rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink">{notice}</p>;
}
