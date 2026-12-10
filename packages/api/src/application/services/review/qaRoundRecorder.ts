import type { ReviewCycleWorkerDao } from "../../database/dao/reviewCycleWorkerDao";
import type { ReviewCycleRecord } from "../../database/dao/reviewCycleDao";
import type { ReviewVerdict } from "./reviewCycleTypes";
import type { QaImageCapture } from "./qaImageCapture";
import type { SessionLog } from "../terminal/sessionLog";
import { logReview } from "./reviewLog";
import type { QaContentDao } from "../../database/dao/qaContentDao";
import { citedBugIds } from "./qaBugCitations";
import { parseBugDocument } from "./qaBugDocument";
import { imageRefsFromSources } from "./qaImageRefs";
import type { QaImageSource } from "./qaImageCapture";

type CycleDao = Pick<ReviewCycleWorkerDao, "openRound" | "roundId" | "reportContentVersion" | "recordReview">;
type RecorderDeps = { cycles: CycleDao; bugs: Pick<QaContentDao, "bugVersionsAt">; images: Pick<QaImageCapture, "prepare">; log: SessionLog };
type QaRoundInput = { cycle: ReviewCycleRecord; sessionId: string; checkoutPath: string; reportPath: string; reportVersionId: string | null; verdict: ReviewVerdict; at: Date };

export class QaRoundRecorder {
  constructor(private readonly deps: RecorderDeps) {}

  async record(input: QaRoundInput) {
    const { cycle, sessionId, reportPath, reportVersionId, verdict, at } = input;
    await this.deps.cycles.openRound({ cycleId: cycle.id, number: cycle.round, reviewSessionId: cycle.reviewSessionId, executeSessionId: cycle.executeSessionId });
    const roundId = await this.deps.cycles.roundId({ cycleId: cycle.id, number: cycle.round });
    const markdown = reportVersionId ? await this.deps.cycles.reportContentVersion(reportVersionId) : null;
    const bugSources = markdown && cycle.kind === "qa" ? await this.bugSources(cycle.taskId, markdown, at) : [];
    const sources = markdown ? [...bugSources, { path: reportPath, markdown }] : [];
    const bugImageCount = imageRefsFromSources(bugSources).length;
    const images = roundId && markdown !== null ? await this.deps.images.prepare({ roundId, taskId: cycle.taskId, projectId: cycle.projectId, checkoutPath: input.checkoutPath, reportPath, markdown, sources }) : [];
    await this.deps.cycles.recordReview({ cycleId: cycle.id, number: cycle.round, verdict, reportPath, reportVersionId, reviewSessionId: sessionId, reviewedAt: at, images });
    this.logCapture(cycle, sessionId, images.length, bugImageCount, images.filter((image) => image.failure !== null));
  }

  private async bugSources(taskId: string, markdown: string, at: Date): Promise<QaImageSource[]> {
    const ids = citedBugIds(markdown).sort();
    const versions = await this.deps.bugs.bugVersionsAt({ taskId, paths: ids.map((id) => `docs/qa/bugs/${id}.md`), at });
    const documents = new Map(versions.map((version) => [version.path, version.markdown]));
    return ids.flatMap((id) => {
      const path = `docs/qa/bugs/${id}.md`;
      const content = documents.get(path);
      if (!content) return [];
      const images = parseBugDocument(content).images;
      return images.length ? [{ path, markdown: images.map(({ alt, path: imagePath }) => `![${alt}](${imagePath})`).join("\n") }] : [];
    });
  }

  private logCapture(cycle: ReviewCycleRecord, sessionId: string, count: number, bugImageCount: number, failures: { failure: string | null }[]) {
    const countFor = (reason: string) => failures.filter((image) => image.failure === reason).length;
    const counts = { failureOutside: countFor("outside"), failureNotFound: countFor("not_found"), failureNotImage: countFor("not_image"), failureTooLarge: countFor("too_large"), failureLimit: countFor("limit") };
    logReview(this.deps.log, "qa_images_captured", { cycleId: cycle.id, taskId: cycle.taskId, kind: cycle.kind, round: cycle.round, role: cycle.stepRole, sessionId, durationMs: 0, imageCount: count, bugImageCount, imageFailures: failures.length, ...counts });
  }
}
