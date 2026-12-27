import { QA_CONTENT_FAILED, QA_FULL_REPORT_LABEL, QA_REPORT_LOADING, qaReportMissing, qaReportTooLarge } from "../qaCopy";
import type { QaTab } from "../hooks/useQaTab";
import { QaMarkdownView } from "./QaMarkdownView";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";

type Props = { round: number; path: string; report: QaTab["report"] };

const fileNameOf = (path: string) => path.split("/").pop() ?? path;
const Note = ({ children, role }: { children: string; role: "status" | "alert" }) => <p role={role} className="text-sm text-ink-2">{children}</p>;

export function QaFullReport({ round, path, report }: Props) {
  if (report.failed) return <Note role="alert">{QA_CONTENT_FAILED}</Note>;
  if (!report.content) return <LoadingSkeleton label={QA_REPORT_LOADING} shape="document" />;
  const body = report.content.report;
  if ("unavailable" in body) return <Note role="status">{body.unavailable === "too_large" ? qaReportTooLarge(body.path || path) : qaReportMissing(body.path || path)}</Note>;
  return (
    <details className="rounded-md border border-line">
      <summary className="cursor-pointer px-3 py-2 text-sm font-medium text-ink">{QA_FULL_REPORT_LABEL}</summary>
      <div className="space-y-3 border-t border-line px-3 py-3">
        <p className="font-mono text-xs text-ink-3 [overflow-wrap:anywhere]">{path}</p>
        <QaMarkdownView source={body.markdown} reportPath={path} round={round} images={report.content.images} documentName={fileNameOf(path)} />
      </div>
    </details>
  );
}
