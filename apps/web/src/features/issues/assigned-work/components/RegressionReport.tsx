import { splitFrontmatter } from "../artifactMarkdown";
import type { RegressionTab } from "../hooks/useRegressionTab";
import { REGRESSION_CONTENT_FAILED, REGRESSION_REPORT_HEADING, REGRESSION_REPORT_LOADING, REGRESSION_REPORT_UNAVAILABLE, regressionCountsText, regressionRoundLabel } from "../regressionCopy";
import type { TerminalScope } from "../terminalContract";
import { QaMarkdownView } from "./QaMarkdownView";
import { RoundDocument } from "./RoundDocument";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";

type Props = { scope: TerminalScope; round: number; reportVersionId: string | null; report: RegressionTab["report"] };

const Note = ({ children, role }: { children: string; role: "status" | "alert" }) => <p role={role} className="text-sm text-ink-2">{children}</p>;

function ReportText({ round, report }: Pick<Props, "round" | "report">) {
  if (report.failed) return <Note role="alert">{REGRESSION_CONTENT_FAILED}</Note>;
  if (!report.content) return <LoadingSkeleton label={REGRESSION_REPORT_LOADING} shape="document" />;
  const markdown = report.content.report;
  if (markdown === null) return <Note role="status">{REGRESSION_REPORT_UNAVAILABLE}</Note>;
  return <QaMarkdownView source={splitFrontmatter(markdown).body} reportPath="" round={round} images={[]} documentName={`regressao-rodada-${round}`} />;
}

export function RegressionReport({ scope, round, reportVersionId, report }: Props) {
  const counts = report.content?.report ? report.content.counts : null;
  return (
    <article aria-label={REGRESSION_REPORT_HEADING} className="space-y-4 rounded-xl border border-line bg-raised px-5 py-5">
      <h3 className="text-sm font-medium text-ink">{REGRESSION_REPORT_HEADING} · {regressionRoundLabel(round)}</h3>
      {counts ? <p className="text-sm font-medium text-ink">{regressionCountsText(counts)}</p> : null}
      <RoundDocument scope={scope} reportVersionId={reportVersionId}><ReportText round={round} report={report} /></RoundDocument>
    </article>
  );
}
