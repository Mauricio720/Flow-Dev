import type { ExecutionSession } from "../executionContract";
import { isFinalSession } from "../executionModel";
import { AWAITING_TOKENS_NOTE, UNRECORDED_TOKENS_NOTE, tokenBreakdownText, tokenTotalText } from "../tokenUsageCopy";

const FLOW_DEV_RUNTIME = "flow_dev";

function missingNote(session: ExecutionSession) {
  return session.runtime !== FLOW_DEV_RUNTIME || isFinalSession(session) ? UNRECORDED_TOKENS_NOTE : AWAITING_TOKENS_NOTE;
}

export function SessionTokenUsage({ session }: { session: ExecutionSession }) {
  return (
    <div className="space-y-0.5 text-xs text-ink-3 tabular-nums">
      {session.tokens ? (
        <>
          <p>{tokenTotalText(session.tokens)}</p>
          <p>{tokenBreakdownText(session.tokens)}</p>
        </>
      ) : <p>{missingNote(session)}</p>}
    </div>
  );
}
