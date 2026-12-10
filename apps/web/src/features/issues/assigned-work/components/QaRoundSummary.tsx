import { impactCounts, isOpenStatus } from "../qaBugModel";
import type { QaBugBrief, QaContentView, QaRoundView } from "../qaContract";
import { QA_NO_ROUND_BUGS, QA_OPERATOR_ACTIONS_HEADING, QA_SUMMARY_HEADING, qaRoundBugsTotal } from "../qaCopy";
import { VERDICT_LABEL } from "../reviewCopy";
import { QaMarkdownView } from "./QaMarkdownView";

type SummarizedRound = { number: number; verdict: NonNullable<QaRoundView["verdict"]>; reportPath: string };
type Props = { round: SummarizedRound; content: QaContentView | null };
type SectionProps = { heading: string; source: string | null; round: SummarizedRound };

function BugTotals({ bugs }: { bugs: QaBugBrief[] }) {
  if (bugs.length === 0) return <p className="text-sm text-ink-2">{QA_NO_ROUND_BUGS}</p>;
  const open = bugs.filter((bug) => isOpenStatus(bug.status)).length;
  const impacts = impactCounts(bugs).map(({ label, count }) => `${label} ${count}`).join(" · ");
  return (
    <div className="space-y-1 text-sm">
      <p className="font-medium text-ink">{qaRoundBugsTotal(bugs.length, open)}</p>
      {impacts ? <p className="text-ink-2">{impacts}</p> : null}
    </div>
  );
}

function SummarySection({ heading, source, round }: SectionProps) {
  if (!source) return null;
  return (
    <section aria-label={heading} className="space-y-1">
      <h4 className="text-sm font-medium text-ink">{heading}</h4>
      <QaMarkdownView source={source} reportPath={round.reportPath} round={round.number} images={[]} documentName={heading} />
    </section>
  );
}

function SummaryBody({ round, content }: { round: SummarizedRound; content: QaContentView }) {
  return (
    <>
      <BugTotals bugs={content.bugs} />
      <SummarySection heading={QA_SUMMARY_HEADING} source={content.summary.overview} round={round} />
      <SummarySection heading={QA_OPERATOR_ACTIONS_HEADING} source={content.summary.operatorActions} round={round} />
    </>
  );
}

export function QaRoundSummary({ round, content }: Props) {
  return (
    <>
      <h3 className="text-lg font-semibold text-ink">{VERDICT_LABEL[round.verdict]}</h3>
      {content && "markdown" in content.report ? <SummaryBody round={round} content={content} /> : null}
    </>
  );
}
