import type { ReviewRoundsState } from "../hooks/useReviewRounds";
import type { ReviewCycleView, ReviewRoundView } from "../reviewContract";
import { REVIEW_STAGE_LABEL } from "../reviewCopy";
import { REVIEW_ROUND_LABEL } from "../reviewRoundCopy";
import { hasReport } from "../reviewRoundModel";
import type { TerminalScope } from "../terminalContract";
import { ReviewBatchList } from "./ReviewBatchList";
import { ReviewFullReport } from "./ReviewFullReport";
import { ReviewRoundList } from "./ReviewRoundList";
import { ReviewRoundSummary } from "./ReviewRoundSummary";
import { RoundDocument } from "./RoundDocument";

type Props = { scope: TerminalScope; cycle: ReviewCycleView | null; rounds: ReviewRoundsState };
type DetailProps = { scope: TerminalScope; round: ReviewRoundView; report: ReviewRoundsState["report"] };

function RoundDetail({ scope, round, report }: DetailProps) {
  if (!hasReport(round)) return null;
  return (
    <article aria-label={REVIEW_ROUND_LABEL} className="space-y-4">
      <div className="space-y-4 rounded-xl border border-line bg-raised px-5 py-5">
        <ReviewRoundSummary verdict={round.verdict!} content={report.content} />
        <ReviewBatchList round={round.number} batches={round.batches} />
      </div>
      <RoundDocument scope={scope} reportVersionId={round.reportVersionId}>
        <ReviewFullReport path={round.reportPath!} report={report} />
      </RoundDocument>
    </article>
  );
}

export function ReviewRounds({ scope, cycle, rounds }: Props) {
  const all = cycle?.rounds ?? [];
  const round = all.find((candidate) => candidate.number === rounds.selectedRound);
  return (
    <section aria-label={REVIEW_STAGE_LABEL} className="space-y-6">
      <ReviewRoundList rounds={all} selected={rounds.selectedRound} onSelect={rounds.select} />
      {round ? <RoundDetail scope={scope} round={round} report={rounds.report} /> : null}
    </section>
  );
}
