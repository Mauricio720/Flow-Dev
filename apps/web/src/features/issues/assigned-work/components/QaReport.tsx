import type { QaRoundView } from "../qaContract";
import { QA_CONTENT_FAILED, QA_REPORT_HEADING, QA_REPORT_LOADING, qaReportMissing, qaReportTooLarge } from "../qaCopy";
import type { QaTab } from "../hooks/useQaTab";
import { QaMarkdownView } from "./QaMarkdownView";

type Props = { round: QaRoundView | undefined; report: QaTab["report"] };

const fileNameOf = (path: string) => path.split("/").pop() ?? path;
const Note = ({ children, role }: { children: string; role: "status" | "alert" }) => <p role={role} className="text-sm text-ink-2">{children}</p>;

function ReportBody({ round, report }: { round: QaRoundView; report: QaTab["report"] }) {
  const path = round.reportPath ?? "";
  if (report.failed) return <Note role="alert">{QA_CONTENT_FAILED}</Note>;
  if (!report.content) return <Note role="status">{QA_REPORT_LOADING}</Note>;
  const body = report.content.report;
  if ("unavailable" in body) return <Note role="status">{body.unavailable === "too_large" ? qaReportTooLarge(body.path || path) : qaReportMissing(body.path || path)}</Note>;
  return <QaMarkdownView source={body.markdown} reportPath={path} round={round.number} images={report.content.images} documentName={fileNameOf(path)} />;
}

export function QaReport({ round, report }: Props) {
  if (!round?.reportPath || !round.verdict) return null;
  return (
    <article aria-label={QA_REPORT_HEADING} className="space-y-3 rounded-xl border border-line bg-raised px-5 py-5">
      <h3 className="font-mono text-[13px] font-medium text-ink [overflow-wrap:anywhere]">{round.reportPath}</h3>
      <ReportBody round={round} report={report} />
    </article>
  );
}
