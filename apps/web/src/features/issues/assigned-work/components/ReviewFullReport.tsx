import { splitFrontmatter } from "../artifactMarkdown";
import type { ReviewRoundsState } from "../hooks/useReviewRounds";
import { REVIEW_CONTENT_FAILED, REVIEW_FULL_REPORT_LABEL, REVIEW_REPORT_LOADING, reviewReportMissing, reviewReportTooLarge } from "../reviewRoundCopy";
import { ReviewMarkdown } from "./ReviewMarkdown";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";

type Props = { path: string; report: ReviewRoundsState["report"] };

const Note = ({ children, role }: { children: string; role: "status" | "alert" }) => <p role={role} className="text-sm text-ink-2">{children}</p>;

export function ReviewFullReport({ path, report }: Props) {
  if (report.failed) return <Note role="alert">{REVIEW_CONTENT_FAILED}</Note>;
  if (!report.content) return <LoadingSkeleton label={REVIEW_REPORT_LOADING} shape="document" />;
  const body = report.content.report;
  if ("unavailable" in body) return <Note role="status">{body.unavailable === "too_large" ? reviewReportTooLarge(body.path || path) : reviewReportMissing(body.path || path)}</Note>;
  return (
    <details className="rounded-md border border-line">
      <summary className="cursor-pointer px-3 py-2 text-sm font-medium text-ink">{REVIEW_FULL_REPORT_LABEL}</summary>
      <div className="space-y-3 border-t border-line px-3 py-3">
        <p className="font-mono text-xs text-ink-3 [overflow-wrap:anywhere]">{path}</p>
        <ReviewMarkdown source={splitFrontmatter(body.markdown).body} />
      </div>
    </details>
  );
}
