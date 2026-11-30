import { reportNotNewReason } from "../reviewCopy";
import { isSafeRelativePath, wasUpdatedDuringStep } from "../reviewStageReader";
import { qaStageDocumentPath } from "./qaStageDocumentPath";
const STAGES_BY_ROLE = {
  qa_plan: ["plano", "bloqueada"],
  qa: ["execute", "aprovada", "ressalvas", "bloqueada"],
  execute: ["qa"],
} as const;
const QA_REPORT_DIRECTORY = "docs/qa/reports/";
const QA_BLOCKED_FALLBACK = "motivo não informado";

export type QaStage = "plano" | "execute" | "aprovada" | "ressalvas" | "bloqueada" | "qa";
export type QaStageReadInput = {
  role: "qa_plan" | "qa" | "execute";
  folder: string;
  stepStartedAt: Date;
  sessionId: string;
  edits: { sessionId: string; path: string; at: Date }[];
  modifiedAt: Record<string, Date>;
  content: string | null;
  previousReportPaths: string[];
};
export type QaStageReadResult = { ok: true; stage: QaStage; reportPath: string | null; reason: string | null } | { ok: false; reason: string };

function fieldsFrom(content: string | null) {
  const fields = { etapa: null as string | null, relatorio: null as string | null, motivo: null as string | null };
  for (const line of content?.split(/\r?\n/) ?? []) {
    const separator = line.indexOf(":");
    if (separator < 0) continue;
    const key = line.slice(0, separator).trim();
    if (key !== "etapa" && key !== "relatorio" && key !== "motivo") continue;
    fields[key] = line.slice(separator + 1).trim() || null;
  }
  return fields;
}

function updatedByTurn(input: QaStageReadInput, path: string) {
  return input.edits.some((edit) => edit.path === path && edit.sessionId === input.sessionId && edit.at.getTime() > input.stepStartedAt.getTime());
}

function validReport(input: QaStageReadInput, path: string | null) {
  if (!path || !isSafeRelativePath(path) || !path.startsWith(QA_REPORT_DIRECTORY) || !path.endsWith(".md")) return false;
  return !input.previousReportPaths.includes(path) && updatedByTurn(input, path);
}

function invalidDocumentReason(role: QaStageReadInput["role"], path: string) {
  const actor = role === "execute" ? "execução" : "QA";
  return `A sessão de ${actor} terminou sem atualizar ${path}.`;
}

export function readQaStage(input: QaStageReadInput): QaStageReadResult {
  const document = qaStageDocumentPath(input.folder);
  const fields = fieldsFrom(input.content);
  const stage = STAGES_BY_ROLE[input.role].find((value) => value === fields.etapa);
  const documentIsFresh = isSafeRelativePath(document) && wasUpdatedDuringStep(input, document);
  if (!documentIsFresh || !stage) return { ok: false, reason: invalidDocumentReason(input.role, document) };
  if (stage === "bloqueada") return { ok: true, stage, reportPath: null, reason: fields.motivo ?? QA_BLOCKED_FALLBACK };
  if (stage === "plano" || stage === "qa") return { ok: true, stage, reportPath: null, reason: null };
  if (!validReport(input, fields.relatorio)) return { ok: false, reason: reportNotNewReason(document) };
  return { ok: true, stage, reportPath: fields.relatorio, reason: null };
}
