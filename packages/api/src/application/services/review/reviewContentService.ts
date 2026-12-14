import type { ReviewContentDao, ReviewContentInput } from "../../database/dao/reviewContentDao";
import { TaskError } from "../tasks/taskErrors";
import { EMPTY_REVIEW_SUMMARY, reviewReportSummary, type ReviewReportSummary } from "./reviewReportSummary";

const MAX_REPORT_BYTES = 1_048_576;

type UnavailableReport = { unavailable: "too_large" | "missing"; path: string };
export type ReviewContent = { report: { markdown: string } | UnavailableReport; summary: ReviewReportSummary };

export class ReviewContentService {
  constructor(private readonly dao: ReviewContentDao) {}

  async content(input: ReviewContentInput): Promise<ReviewContent> {
    const round = await this.dao.roundContent(input);
    if (!round) throw new TaskError("task_unavailable");
    const path = round.reportPath ?? "";
    if (round.tooLarge) return unavailable({ unavailable: "too_large", path });
    if (round.markdown === null) return unavailable({ unavailable: "missing", path });
    if (Buffer.byteLength(round.markdown, "utf8") > MAX_REPORT_BYTES) return unavailable({ unavailable: "too_large", path });
    return { report: { markdown: round.markdown }, summary: reviewReportSummary(round.markdown) };
  }
}

function unavailable(report: UnavailableReport): ReviewContent {
  return { report, summary: EMPTY_REVIEW_SUMMARY };
}
