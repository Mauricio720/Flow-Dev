import type { ReviewCycleRecord } from "../../database/dao/reviewCycleDao";
import type { ReviewCycleWorkerDao, ReviewSessionTurn } from "../../database/dao/reviewCycleWorkerDao";
import type { CheckoutFileReader } from "../../terminal/checkoutFileReader";
import type { BaseIntegrationDao } from "../../database/dao/baseIntegrationDao";
import type { CaptureCandidate } from "../terminal/artifactCapturePlan";
import { integrationReportPath } from "./cycleProfiles/integrationReportPath";
import { readRegressionStage, type RegressionStageReadInput, type RegressionStageReadResult } from "./cycleProfiles/regressionStageValidation";
import { regressionStageDocumentPath } from "./cycleProfiles/regressionStageDocumentPath";

const REGRESSION_SKILL = "spec-conformance";
export type LoadedRegressionStage = Exclude<RegressionStageReadResult, { ok: true }> | (Extract<RegressionStageReadResult, { ok: true }> & { reportVersionId: string | null });
export type RegressionStageLoaderDeps = { cycles: Pick<ReviewCycleWorkerDao, "previousReportPaths" | "reportVersionId">; files: CheckoutFileReader; captureStop: (sessionId: string, extra: CaptureCandidate[]) => Promise<void>; integrations: Pick<BaseIntegrationDao, "listForCycle"> };

export class RegressionStageLoader {
  constructor(private readonly deps: RegressionStageLoaderDeps) {}

  async execution(cycle: ReviewCycleRecord, turn: ReviewSessionTurn) {
    const documentPath = regressionStageDocumentPath(cycle.tasksFolder);
    const document = await this.deps.files.read({ checkoutPath: turn.checkoutPath, path: documentPath });
    const result = readRegressionStage({ role: "execute", folder: cycle.tasksFolder, stepStartedAt: cycle.stepStartedAt!, sessionId: cycle.executeSessionId!, edits: turn.edits, modifiedAt: document.kind === "content" ? { [documentPath]: document.modifiedAt } : {}, content: document.kind === "content" ? document.content : null, reportContent: null, previousReportPaths: [] });
    return result;
  }

  async integration(cycle: ReviewCycleRecord, turn: ReviewSessionTurn) {
    const documentPath = regressionStageDocumentPath(cycle.tasksFolder);
    const document = await this.deps.files.read({ checkoutPath: turn.checkoutPath, path: documentPath });
    const content = document.kind === "content" ? document.content : null;
    const modifiedAt = document.kind === "content" ? { [documentPath]: document.modifiedAt } : {};
    const reportPath = await this.integrationReportOf(cycle);
    const report = reportPath ? await this.deps.files.read({ checkoutPath: turn.checkoutPath, path: reportPath }) : null;
    if (reportPath && report?.kind === "content") modifiedAt[reportPath] = report.modifiedAt;
    const reportContent = report?.kind === "content" ? report.content : null;
    const result = readRegressionStage({ role: "integrate", folder: cycle.tasksFolder, stepStartedAt: cycle.stepStartedAt!, sessionId: cycle.executeSessionId!, edits: turn.edits, modifiedAt, content, reportContent, previousReportPaths: [], integrationReportPath: reportPath });
    if (!result.ok) return result;
    return { ...result, reportContent: result.stage === "integrada" ? reportContent : null };
  }

  private async integrationReportOf(cycle: ReviewCycleRecord) {
    const records = await this.deps.integrations.listForCycle(cycle.id);
    const open = records.find((record) => record.result === "resolving");
    return open ? integrationReportPath(cycle.tasksFolder, open.id) : null;
  }

  async load(cycle: ReviewCycleRecord, turn: ReviewSessionTurn): Promise<LoadedRegressionStage> {
    const documentPath = regressionStageDocumentPath(cycle.tasksFolder);
    const document = await this.deps.files.read({ checkoutPath: turn.checkoutPath, path: documentPath });
    const content = document.kind === "content" ? document.content : null;
    const modifiedAt = document.kind === "content" ? { [documentPath]: document.modifiedAt } : {};
    const reportPath = content ? reportPathFrom(content) : null;
    const previousReportPaths = await this.deps.cycles.previousReportPaths({ cycleId: cycle.id, round: cycle.round });
    await this.deps.captureStop(cycle.reviewSessionId!, reportPath ? [{ path: reportPath, skill: REGRESSION_SKILL }] : []);
    return this.readStage({ cycle, turn, content, modifiedAt, previousReportPaths, reportPath });
  }

  private async readStage(input: { cycle: ReviewCycleRecord; turn: ReviewSessionTurn; content: string | null; modifiedAt: Record<string, Date>; previousReportPaths: string[]; reportPath: string | null }): Promise<LoadedRegressionStage> {
    const { cycle, turn, content, modifiedAt, previousReportPaths, reportPath } = input;
    const report = reportPath ? await this.deps.files.read({ checkoutPath: turn.checkoutPath, path: reportPath }) : null;
    if (report?.kind === "failed" && report.reason === "too_large") return { ok: false, reason: "O relatório de Regressão excede 1 MB." };
    if (report?.kind === "content") modifiedAt[reportPath!] = report.modifiedAt;
    const result = this.resultInput({ cycle, turn, content, modifiedAt, previousReportPaths, reportContent: report?.kind === "content" ? report.content : null });
    if (!result.ok) return result;
    if (!reportPath) return { ...result, reportVersionId: null };
    const reportVersionId = await this.deps.cycles.reportVersionId({ taskId: cycle.taskId, path: reportPath });
    return reportVersionId ? { ...result, reportVersionId } : { ok: false, reason: `O relatório ${reportPath} não foi capturado.` };
  }

  private resultInput(input: { cycle: ReviewCycleRecord; turn: ReviewSessionTurn; content: string | null; modifiedAt: Record<string, Date>; previousReportPaths: string[]; reportContent: string | null }) {
    const { cycle, turn, content, modifiedAt, previousReportPaths, reportContent } = input;
    const stageInput: RegressionStageReadInput = { role: "regression", folder: cycle.tasksFolder, stepStartedAt: cycle.stepStartedAt!, sessionId: cycle.reviewSessionId!, edits: turn.edits, modifiedAt, content, reportContent, previousReportPaths };
    return readRegressionStage(stageInput);
  }
}

function reportPathFrom(content: string) {
  for (const line of content.split(/\r?\n/)) if (line.startsWith("relatorio:")) return line.slice("relatorio:".length).trim() || null;
  return null;
}
