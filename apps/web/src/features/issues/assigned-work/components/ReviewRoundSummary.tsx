import type { ReviewContentView, ReviewRoundView } from "../reviewContract";
import { VERDICT_LABEL } from "../reviewCopy";
import { REVIEW_FINDINGS_HEADING, REVIEW_NO_FINDINGS, REVIEW_PENDING_HEADING } from "../reviewRoundCopy";
import { severityCounts } from "../reviewRoundModel";
import { ReviewFindingCard } from "./ReviewFindingCard";
import { ReviewMarkdown } from "./ReviewMarkdown";

type Summary = ReviewContentView["summary"];
type Props = { verdict: NonNullable<ReviewRoundView["verdict"]>; content: ReviewContentView | null };

function Findings({ findings }: { findings: Summary["findings"] }) {
  if (findings.length === 0) return <p className="text-sm text-ink-2">{REVIEW_NO_FINDINGS}</p>;
  return (
    <section aria-label={REVIEW_FINDINGS_HEADING} className="space-y-2">
      <p className="text-sm font-medium text-ink">{severityCounts(findings)}</p>
      <ul aria-label={REVIEW_FINDINGS_HEADING} className="space-y-1.5">
        {findings.map((finding, index) => <li key={`${finding.id}-${index}`}><ReviewFindingCard finding={finding} /></li>)}
      </ul>
    </section>
  );
}

function Pending({ pending }: { pending: Summary["pending"] }) {
  if (!pending) return null;
  const heading = REVIEW_PENDING_HEADING[pending.kind];
  return (
    <section aria-label={heading} className="space-y-1">
      <h4 className="text-sm font-medium text-ink">{heading}</h4>
      <ReviewMarkdown source={pending.markdown} />
    </section>
  );
}

export function ReviewRoundSummary({ verdict, content }: Props) {
  const summary = content && "markdown" in content.report ? content.summary : null;
  return (
    <>
      <h3 className="text-lg font-semibold text-ink">{VERDICT_LABEL[verdict]}</h3>
      {summary?.reason ? <ReviewMarkdown source={summary.reason} /> : null}
      {summary ? <Findings findings={summary.findings} /> : null}
      {summary ? <Pending pending={summary.pending} /> : null}
    </>
  );
}
