import type { ReviewCycleWorkerDao } from "../../database/dao/reviewCycleWorkerDao";
import type { ReviewCycleRecord } from "../../database/dao/reviewCycleDao";
import type { ReviewVerdict } from "./reviewCycleTypes";
import type { QaImageCapture } from "./qaImageCapture";
import type { SessionLog } from "../terminal/sessionLog";
import { logReview } from "./reviewLog";

type CycleDao = Pick<ReviewCycleWorkerDao, "openRound" | "roundId" | "reportContentVersion" | "recordReview">;
type RecorderDeps = { cycles: CycleDao; images: Pick<QaImageCapture, "prepare">; log: SessionLog };
type QaRoundInput = { cycle: ReviewCycleRecord; sessionId: string; checkoutPath: string; reportPath: string; reportVersionId: string | null; verdict: ReviewVerdict; at: Date };

export class QaRoundRecorder {
  constructor(private readonly deps: RecorderDeps) {}

  async record(input: QaRoundInput) {
    const { cycle, sessionId, reportPath, reportVersionId, verdict, at } = input;
    await this.deps.cycles.openRound({ cycleId: cycle.id, number: cycle.round, reviewSessionId: cycle.reviewSessionId, executeSessionId: cycle.executeSessionId });
    const roundId = await this.deps.cycles.roundId({ cycleId: cycle.id, number: cycle.round });
    const markdown = reportVersionId ? await this.deps.cycles.reportContentVersion(reportVersionId) : null;
    const images = roundId && markdown !== null ? await this.deps.images.prepare({ roundId, taskId: cycle.taskId, projectId: cycle.projectId, checkoutPath: input.checkoutPath, reportPath, markdown }) : [];
    await this.deps.cycles.recordReview({ cycleId: cycle.id, number: cycle.round, verdict, reportPath, reportVersionId, reviewSessionId: sessionId, reviewedAt: at, images });
    this.logCapture(cycle, sessionId, images.length, images.filter((image) => image.failure !== null));
  }

  private logCapture(cycle: ReviewCycleRecord, sessionId: string, count: number, failures: { failure: string | null }[]) {
    const countFor = (reason: string) => failures.filter((image) => image.failure === reason).length;
    const counts = { failureOutside: countFor("outside"), failureNotFound: countFor("not_found"), failureNotImage: countFor("not_image"), failureTooLarge: countFor("too_large"), failureLimit: countFor("limit") };
    logReview(this.deps.log, "qa_images_captured", { cycleId: cycle.id, taskId: cycle.taskId, kind: cycle.kind, round: cycle.round, role: cycle.stepRole, sessionId, durationMs: 0, imageCount: count, imageFailures: failures.length, ...counts });
  }
}
