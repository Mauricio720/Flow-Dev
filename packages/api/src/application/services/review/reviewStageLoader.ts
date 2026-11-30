import type { ReviewCycleWorkerDao, ReviewSessionTurn } from "../../database/dao/reviewCycleWorkerDao";
import type { ReviewCycleRecord } from "../../database/dao/reviewCycleDao";
import type { CheckoutFileReader } from "../../terminal/checkoutFileReader";
import type { CaptureCandidate } from "../terminal/artifactCapturePlan";
import type { ReviewRole, ReviewStage } from "./reviewCycleTypes";
import { reportNotNewReason } from "./reviewCopy";
import { stageDocumentPath } from "./reviewPrompts";
import { parseStageDocument, reportNumber } from "./reviewStageReader";
import type { QaStage } from "./cycleProfiles/qaStageValidation";
import { qaProfile } from "./cycleProfiles/qaProfile";
import { reviewProfile } from "./cycleProfiles/reviewProfile";

const REVIEW_SKILL = "spec-conformance";
const QA_SKILL = "qa-execution";

export type ReviewStageLoaderDeps = { cycles: Pick<ReviewCycleWorkerDao, "previousReportPath" | "previousReportPaths" | "reportVersionId" | "runningBatch">; files: CheckoutFileReader; captureStop: (sessionId: string, extra: CaptureCandidate[]) => Promise<void> };
export type LoadedReviewStage = { ok: true; stage: ReviewStage; reportPath: string; reportVersionId: string } | { ok: false; reason: string };
export type LoadedExecutionStage = { ok: true; stage: ReviewStage | QaStage } | { ok: false; reason: string };
export type LoadedQaStage = { ok: true; stage: QaStage; reportPath: string | null; reportVersionId: string | null; reason: string | null } | { ok: false; reason: string };
type StageFiles = { content: string | null; modifiedAt: Record<string, Date> };

export class ReviewStageLoader {
  constructor(private readonly deps: ReviewStageLoaderDeps) {}

  async review(cycle: ReviewCycleRecord, turn: ReviewSessionTurn): Promise<LoadedReviewStage> {
    const previous = await this.deps.cycles.previousReportPath({ cycleId: cycle.id, round: cycle.round });
    const result = await this.read({ cycle, turn, role: "review", previousReportNumber: reportNumber(previous, cycle.tasksFolder), expectedBatch: null, legacy: true });
    const reportPath = result.ok ? result.reportPath : null;
    await this.deps.captureStop(cycle.reviewSessionId!, reportPath ? [{ path: reportPath, skill: REVIEW_SKILL }] : []);
    if (!result.ok) return result;
    const notNew = { ok: false as const, reason: reportNotNewReason(stageDocumentPath(cycle.tasksFolder)) };
    if (!reportPath) return notNew;
    const reportVersionId = await this.deps.cycles.reportVersionId({ taskId: cycle.taskId, path: reportPath });
    return reportVersionId ? { ok: true, stage: result.stage, reportPath, reportVersionId } : notNew;
  }

  async execution(cycle: ReviewCycleRecord, turn: ReviewSessionTurn, expectedBatch: number | null = null, hasBatch = false): Promise<LoadedExecutionStage> {
    if (cycle.kind === "qa") return this.qaExecution(cycle, turn);
    const result = await this.read({ cycle, turn, role: "execute", previousReportNumber: null, expectedBatch, legacy: !hasBatch });
    return result.ok ? { ok: true, stage: result.stage } : result;
  }

  private async qaExecution(cycle: ReviewCycleRecord, turn: ReviewSessionTurn): Promise<LoadedExecutionStage> {
    const documentPath = qaProfile.stageDocumentPath(cycle.tasksFolder);
    const document = await this.deps.files.read({ checkoutPath: turn.checkoutPath, path: documentPath });
    const result = qaProfile.readStage({ role: "execute", folder: cycle.tasksFolder, stepStartedAt: cycle.stepStartedAt!, sessionId: cycle.executeSessionId!, edits: turn.edits, modifiedAt: document.kind === "content" ? { [documentPath]: document.modifiedAt } : {}, content: document.kind === "content" ? document.content : null, previousReportPaths: [] });
    return result.ok ? { ok: true, stage: result.stage } : result;
  }

  async qa(cycle: ReviewCycleRecord, turn: ReviewSessionTurn): Promise<LoadedQaStage> {
    const documentPath = qaProfile.stageDocumentPath(cycle.tasksFolder);
    const previous = await this.deps.cycles.previousReportPaths({ cycleId: cycle.id, round: cycle.round });
    const reportPath = await this.qaReportPath(turn.checkoutPath, documentPath);
    const capture = reportPath ? [{ path: reportPath, skill: QA_SKILL }] : [];
    await this.deps.captureStop(cycle.reviewSessionId!, capture);
    const document = await this.deps.files.read({ checkoutPath: turn.checkoutPath, path: documentPath });
    const modifiedAt = document.kind === "content" ? { [documentPath]: document.modifiedAt } : {};
    let tooLarge = false;
    if (reportPath) {
      const report = await this.deps.files.read({ checkoutPath: turn.checkoutPath, path: reportPath });
      if (report.kind === "content") modifiedAt[reportPath] = report.modifiedAt;
      tooLarge = report.kind === "failed" && report.reason === "too_large";
    }
    const result = qaProfile.readStage({ role: cycle.stepRole as "qa_plan" | "qa", folder: cycle.tasksFolder, stepStartedAt: cycle.stepStartedAt!, sessionId: cycle.reviewSessionId!, edits: turn.edits, modifiedAt, content: document.kind === "content" ? document.content : null, previousReportPaths: previous });
    if (!result.ok) return result;
    const reportVersionId = result.reportPath && !tooLarge ? await this.deps.cycles.reportVersionId({ taskId: cycle.taskId, path: result.reportPath }) : null;
    if (result.reportPath && !reportVersionId && !tooLarge) return { ok: false, reason: reportNotNewReason(documentPath) };
    return { ...result, reportVersionId };
  }

  private async qaReportPath(checkoutPath: string, documentPath: string) {
    const document = await this.deps.files.read({ checkoutPath, path: documentPath });
    if (document.kind !== "content") return null;
    for (const line of document.content.split(/\r?\n/)) {
      const separator = line.indexOf(":");
      if (separator >= 0 && line.slice(0, separator).trim() === "relatorio") return line.slice(separator + 1).trim() || null;
    }
    return null;
  }

  private async read(input: { cycle: ReviewCycleRecord; turn: ReviewSessionTurn; role: ReviewRole; previousReportNumber: number | null; expectedBatch: number | null; legacy: boolean }) {
    const { cycle, turn, role, previousReportNumber, expectedBatch, legacy } = input;
    const files = await this.stageFiles(turn.checkoutPath, stageDocumentPath(cycle.tasksFolder), role);
    const sessionId = role === "review" ? cycle.reviewSessionId! : cycle.executeSessionId!;
    return reviewProfile.readStage({ role, folder: cycle.tasksFolder, stepStartedAt: cycle.stepStartedAt!, sessionId, edits: turn.edits, ...files, previousReportNumber, expectedBatch, legacy });
  }

  private async stageFiles(checkoutPath: string, documentPath: string, role: ReviewRole): Promise<StageFiles> {
    const document = await this.deps.files.read({ checkoutPath, path: documentPath });
    if (document.kind !== "content") return { content: null, modifiedAt: {} };
    const modifiedAt: Record<string, Date> = { [documentPath]: document.modifiedAt };
    const reportPath = role === "review" ? parseStageDocument(document.content).relatorio : null;
    const report = reportPath ? await this.deps.files.read({ checkoutPath, path: reportPath }) : null;
    if (reportPath && report?.kind === "content") modifiedAt[reportPath] = report.modifiedAt;
    return { content: document.content, modifiedAt };
  }
}
