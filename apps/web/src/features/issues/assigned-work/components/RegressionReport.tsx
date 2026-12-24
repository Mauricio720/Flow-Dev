import { splitFrontmatter } from "../artifactMarkdown";
import type { RegressionTab } from "../hooks/useRegressionTab";
import { REGRESSION_CONTENT_FAILED, REGRESSION_REPORT_HEADING, REGRESSION_REPORT_LOADING, REGRESSION_REPORT_UNAVAILABLE, regressionCountsText, regressionRoundLabel } from "../regressionCopy";
import { QaMarkdownView } from "./QaMarkdownView";

type Props = { round: number; report: RegressionTab["report"] };

const Note = ({ children, role }: { children: string; role: "status" | "alert" }) => <p role={role} className="text-sm text-ink-2">{children}</p>;

function ReportBody({ round, report }: Props) {
  if (report.failed) return <Note role="alert">{REGRESSION_CONTENT_FAILED}</Note>;
  if (!report.content) return <Note role="status">{REGRESSION_REPORT_LOADING}</Note>;
  const { report: markdown, counts } = report.content;
  if (markdown === null) return <Note role="status">{REGRESSION_REPORT_UNAVAILABLE}</Note>;
  return (
    <>
      {counts ? <p className="text-sm font-medium text-ink">{regressionCountsText(counts)}</p> : null}
      <QaMarkdownView source={splitFrontmatter(markdown).body} reportPath="" round={round} images={[]} documentName={`regressao-rodada-${round}`} />
    </>
  );
}

export function RegressionReport({ round, report }: Props) {
  return (
    <article aria-label={REGRESSION_REPORT_HEADING} className="space-y-4 rounded-xl border border-line bg-raised px-5 py-5">
      <h3 className="text-sm font-medium text-ink">{REGRESSION_REPORT_HEADING} · {regressionRoundLabel(round)}</h3>
      <ReportBody round={round} report={report} />
    </article>
  );
}
