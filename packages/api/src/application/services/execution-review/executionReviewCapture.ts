import type { CriteriaRecord } from "../../database/dao/criteriaDao";
import type { CapturedReport, ExecutionReviewRecord } from "../../database/dao/executionReviewDao";
import { parseExecutionReviewBlock, validateReportPath, type RefusalReason } from "./executionReviewBlock";
import { readExecutionReviewReport, type ExecutionReviewReport } from "./executionReviewReport";
import type { ExecutionReviewDeps } from "./executionReviewStepTypes";

export type CaptureRequest = { review: ExecutionReviewRecord; targetId: string; criteria: CriteriaRecord; text: string };
export type CapturedRound = { reportPath: string; report: CapturedReport; reading: ExecutionReviewReport };
export type CaptureResult = { captured: CapturedRound } | { refusal: RefusalReason };

export class ExecutionReviewCapture {
  constructor(private readonly deps: ExecutionReviewDeps) {}

  async read(request: CaptureRequest): Promise<CaptureResult> {
    const { block } = parseExecutionReviewBlock(request.text);
    if (!block?.valid) return { refusal: "block_format" };
    const outside = validateReportPath(block.path, request.criteria.path);
    if (outside) return { refusal: outside };
    await this.deps.capture(request.targetId, block.path);
    const report = await this.deps.reviews.capturedReport(request.review.taskId, block.path);
    if (!report) return { refusal: "missing_file" };
    if (await this.isRepeated(request.review, report)) return { refusal: "repeated_version" };
    const reading = readExecutionReviewReport(report.content);
    if ("refusal" in reading) return { refusal: reading.refusal };
    return { captured: { reportPath: block.path, report, reading } };
  }

  private async isRepeated(review: ExecutionReviewRecord, report: CapturedReport) {
    const last = (await this.deps.reviews.listRounds(review.id)).at(-1);
    return last !== undefined && last.reportArtifactId === report.artifactId && report.version <= last.reportVersion;
  }
}
