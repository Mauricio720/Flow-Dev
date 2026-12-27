import type { ExecutionSession } from "../executionContract";
import { isFinalSession } from "../executionModel";
import { AWAITING_TOKENS_NOTE, SESSION_TOKENS_LABEL, TOKENS_TOTAL_SUFFIX, UNRECORDED_TOKENS_NOTE, tokenBreakdownText, tokenTotalText } from "../tokenUsageCopy";

const FLOW_DEV_RUNTIME = "flow_dev";

function missingNote(session: ExecutionSession) {
  return session.runtime !== FLOW_DEV_RUNTIME || isFinalSession(session) ? UNRECORDED_TOKENS_NOTE : AWAITING_TOKENS_NOTE;
}

export function SessionTokenUsage({ session }: { session: ExecutionSession }) {
  if (!session.tokens) return <p className="text-sm text-ink-2">{missingNote(session)}</p>;
  return (
    <div className="flex flex-wrap items-baseline gap-x-2 text-xs leading-5 text-ink-2 tabular-nums">
      <p className="font-medium">{SESSION_TOKENS_LABEL}</p>
      <p><strong className="text-sm font-semibold text-ink">{tokenTotalText(session.tokens)}</strong> {TOKENS_TOTAL_SUFFIX}</p>
      <p>{tokenBreakdownText(session.tokens)}</p>
    </div>
  );
}
