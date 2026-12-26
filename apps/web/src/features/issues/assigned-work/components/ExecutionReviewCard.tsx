import { BLOCKED_REASONS_LABEL, EXECUTION_REVIEW_TITLE } from "../executionReviewCopy";
import type { ExecutionReviewData } from "../executionReviewContract";
import { blockedReasonsOf, executionReviewHeadline, executionReviewLimitNote, executionReviewNote } from "../executionReviewModel";
import type { ExecutionReviewDecisionState } from "../hooks/useExecutionReviewDecision";
import type { TerminalScope } from "../terminalContract";
import { ExecutionReviewDecision } from "./ExecutionReviewDecision";
import { ExecutionReviewReport } from "./ExecutionReviewReport";

type Props = { scope: TerminalScope; view: ExecutionReviewData; decision: ExecutionReviewDecisionState };

const FRAME = "space-y-3 rounded-xl border-2 border-clarify/40 bg-raised p-4";

function BlockedReasons({ view }: { view: ExecutionReviewData }) {
  const reasons = blockedReasonsOf(view);
  if (reasons.length === 0) return null;
  return (
    <ul aria-label={BLOCKED_REASONS_LABEL} className="list-disc space-y-1 pl-5 text-sm leading-relaxed text-ink-2 [overflow-wrap:anywhere]">
      {reasons.map((reason) => <li key={reason.id}><span className="font-mono text-xs text-ink-3">{reason.id}</span> {reason.reason}</li>)}
    </ul>
  );
}

export function ExecutionReviewCard({ scope, view, decision }: Props) {
  const last = view.rounds.at(-1);
  const note = executionReviewNote(view);
  const limit = executionReviewLimitNote(view);
  const canDecide = view.actions.includes("accept") && view.actions.includes("guide");
  return (
    <section aria-label={EXECUTION_REVIEW_TITLE} className={FRAME}>
      <h3 aria-live="polite" aria-atomic="true" className="text-[15px] font-semibold text-ink [overflow-wrap:anywhere]">{executionReviewHeadline(view)}</h3>
      {limit && <p role="status" className="text-sm font-medium text-clarify-ink">{limit}</p>}
      <BlockedReasons view={view} />
      {note && <p role="status" className="text-xs text-ink-3 [overflow-wrap:anywhere]">{note}</p>}
      {last && <ExecutionReviewReport key={`${last.reportArtifactId}:${last.reportVersion}`} scope={scope} round={last} />}
      {canDecide && <ExecutionReviewDecision pending={decision.pending} error={decision.error} onAccept={() => void decision.accept()} onGuide={(guidance) => void decision.guide(guidance)} />}
    </section>
  );
}
