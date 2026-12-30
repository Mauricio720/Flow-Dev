import { reportNotNewReason } from "../reviewCopy";
import { isSafeRelativePath, wasUpdatedDuringStep } from "../reviewStageReader";
import { readRegressionReport, type RegressionCounts } from "../regressionReport";
import { regressionStageDocumentPath } from "./regressionStageDocumentPath";

export type RegressionRole = "regression" | "execute" | "integrate";
export type RegressionStage = "aprovada" | "quebras" | "bloqueada" | "regressao" | "integrada";
export type RegressionStageReadInput = {
  role: RegressionRole; folder: string; stepStartedAt: Date; sessionId: string;
  edits: { sessionId: string; path: string; at: Date }[]; modifiedAt: Record<string, Date>;
  content: string | null; reportContent: string | null; previousReportPaths: string[]; integrationReportPath?: string | null;
};
export type RegressionStageReadResult =
  | { ok: true; stage: RegressionStage; reportPath: string | null; reason: string | null; counts: RegressionCounts }
  | { ok: false; reason: string };

function fieldsFrom(content: string | null) {
  const fields = { etapa: null as string | null, relatorio: null as string | null, motivo: null as string | null };
  for (const line of content?.split(/\r?\n/) ?? []) {
    const separator = line.indexOf(":");
    if (separator < 0) continue;
    const key = line.slice(0, separator).trim();
    if (key === "etapa" || key === "relatorio" || key === "motivo") fields[key] = line.slice(separator + 1).trim() || null;
  }
  return fields;
}

function validReport(input: RegressionStageReadInput, path: string | null) {
  const prefix = input.folder ? `${input.folder}/regressao/` : "regressao/";
  return Boolean(path && isSafeRelativePath(path) && path.startsWith(prefix) && path.endsWith(".md") && !input.previousReportPaths.includes(path) && wasUpdatedDuringStep(input, path));
}

function readIntegrated(input: RegressionStageReadInput, path: string | null): RegressionStageReadResult {
  const expected = input.integrationReportPath;
  if (!expected || path !== expected) return { ok: false, reason: wrongIntegrationReportReason(expected ?? null) };
  if (input.reportContent === null) return { ok: false, reason: "O relatório da integração não foi capturado." };
  if (!wasUpdatedDuringStep(input, expected)) return { ok: false, reason: `O relatório ${expected} não foi atualizado neste passo.` };
  return { ok: true, stage: "integrada", reportPath: expected, reason: null, counts: countsZero() };
}

function wrongIntegrationReportReason(expected: string | null) {
  return expected ? `A sessão de integração não informou o relatório desta integração: ${expected}.` : "Não há integração em andamento para conferir.";
}

function countsZero() { return { feature: 0, base: 0, unstable: 0 }; }
function validStage(stage: string | null): stage is RegressionStage { return stage === "aprovada" || stage === "quebras" || stage === "bloqueada" || stage === "regressao" || stage === "integrada"; }

export function readRegressionStage(input: RegressionStageReadInput): RegressionStageReadResult {
  const document = regressionStageDocumentPath(input.folder);
  const fields = fieldsFrom(input.content);
  const stage = fields.etapa;
  if (!isSafeRelativePath(document) || !wasUpdatedDuringStep(input, document) || !validStage(stage) || (input.role === "execute" && stage !== "regressao") || (input.role === "integrate" && stage !== "integrada" && stage !== "bloqueada")) return { ok: false, reason: `A sessão de ${input.role === "execute" ? "execução" : input.role === "integrate" ? "integração" : "Regressão"} terminou sem atualizar ${document}.` };
  if (input.role === "integrate" && stage === "integrada") return readIntegrated(input, fields.relatorio);
  if (stage === "regressao") return { ok: true, stage, reportPath: null, reason: null, counts: countsZero() };
  if (stage === "bloqueada") return { ok: true, stage, reportPath: null, reason: fields.motivo ?? "motivo não informado", counts: countsZero() };
  if (!validReport(input, fields.relatorio) || input.reportContent === null) return { ok: false, reason: reportNotNewReason(document) };
  const report = readRegressionReport(input.reportContent);
  if (!report.ok) return report;
  if ((stage === "aprovada") !== (report.counts.feature === 0)) return { ok: false, reason: "O veredito não corresponde às falhas classificadas como feature." };
  return { ok: true, stage, reportPath: fields.relatorio, reason: null, counts: report.counts };
}
