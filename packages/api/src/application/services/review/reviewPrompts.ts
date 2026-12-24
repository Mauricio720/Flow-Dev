import { requireInside, requireRelativePath } from "../terminal/taskPlanPrompts";
import { CAVEATS_PROMPT, FIX_EXECUTION_RULES, EXECUTE_CONTINUATION, EXECUTE_INITIAL_PROMPT, PARTIAL_REVIEW_NOTE, REVIEW_CONTINUATION, REVIEW_INITIAL_PROMPT } from "./reviewCopy";
import type { ReviewBasis } from "./reviewBasis";
import { fixLedgerPath } from "./reviewPromptPaths";
import { DIRECT_EXECUTION_RULE, directReviewContinuation, directReviewInitial } from "./reviewDirectCopy";
import { FEATURE_TESTS_RULE } from "../terminal/featureTestsRule";

type ReviewPromptInput = { folder: string; partial: boolean; basis?: ReviewBasis };
type ExecutePromptInput = { folder: string; reportPath: string; basis?: ReviewBasis };
type BatchPromptInput = { reportPath: string; batchNumber: number };
const TASKS_BASIS: ReviewBasis = "tasks";

function safeFolder(folder: string) {
  return folder === "" ? "" : requireRelativePath(folder);
}

function documentFor(folder: string) {
  return folder === "" ? "reviews/etapa.md" : `${safeFolder(folder)}/reviews/etapa.md`;
}

function reportFor(folder: string, reportPath: string) {
  const safeReport = requireRelativePath(reportPath);
  return requireInside(safeFolder(folder), safeReport);
}

function renderReviewPrompt(template: string, folder: string, partial: boolean) {
  const safeFolderPath = safeFolder(folder);
  const pasta = safeFolderPath || "raiz do checkout";
  const reportPath = safeFolderPath ? `${safeFolderPath}/reviews` : "reviews";
  const prompt = template.replaceAll("{pasta}", pasta).replaceAll("{reportFolder}", reportPath).replaceAll("{documento}", documentFor(folder));
  const withPartial = partial ? `${prompt} ${PARTIAL_REVIEW_NOTE}` : prompt;
  return `${withPartial} ${FEATURE_TESTS_RULE}`;
}

export function stageDocumentPath(folder: string) {
  return documentFor(folder);
}

function renderExecutePrompt(template: string, input: ExecutePromptInput) {
  const report = reportFor(input.folder, input.reportPath);
  const prompt = template.replaceAll("{caminho}", report).replaceAll("{registro}", fixLedgerPath(report)).replaceAll("{documento}", documentFor(input.folder));
  const withCriteriaRule = (input.basis ?? TASKS_BASIS) === TASKS_BASIS ? prompt : `${prompt} ${DIRECT_EXECUTION_RULE}`;
  return `${withCriteriaRule} ${FEATURE_TESTS_RULE}`;
}

export function reviewInitialPrompt(input: ReviewPromptInput) {
  const basis = input.basis ?? TASKS_BASIS;
  return renderReviewPrompt(basis === "tasks" ? REVIEW_INITIAL_PROMPT : directReviewInitial(basis), input.folder, input.partial);
}

export function reviewContinuation(input: ReviewPromptInput) {
  const basis = input.basis ?? TASKS_BASIS;
  return renderReviewPrompt(basis === "tasks" ? REVIEW_CONTINUATION : directReviewContinuation(basis), input.folder, input.partial);
}

export function executeInitialPrompt(input: ExecutePromptInput) {
  return renderExecutePrompt(EXECUTE_INITIAL_PROMPT, input);
}

export function executeContinuation(input: ExecutePromptInput) {
  return renderExecutePrompt(EXECUTE_CONTINUATION, input);
}

export function caveatsPrompt(input: ExecutePromptInput) {
  return renderExecutePrompt(CAVEATS_PROMPT, input);
}

function batchDocument(reportPath: string) {
  const safeReport = requireRelativePath(reportPath);
  return `${safeReport.slice(0, safeReport.lastIndexOf("/"))}/etapa.md`;
}

function batchPrompt(input: BatchPromptInput, opening: string, caveats = false) {
  const report = requireRelativePath(input.reportPath);
  const batch = `lote ${input.batchNumber}`;
  const task = caveats ? `Corrija as ressalvas do ${batch} do relatório ${report} que dependem de código` : `${opening} apenas o ${batch} do relatório ${report}`;
  const checks = caveats ? "rode as verificações do lote que ele pede antes de terminar" : "rode as verificações do lote antes de terminar";
  const rules = FIX_EXECUTION_RULES.replaceAll("{registro}", fixLedgerPath(report));
  return `${task}, na ordem do "Prompt de correção" dele, e ${checks}. ${rules} ${FEATURE_TESTS_RULE} Não faça commit, push nem PR sem eu pedir. Ao terminar, grave "etapa: review" e "lote: ${input.batchNumber}" em ${batchDocument(report)}.`;
}

export function batchStartPrompt(input: BatchPromptInput) {
  return batchPrompt(input, "Corrija");
}

export function batchContinuePrompt(input: BatchPromptInput) {
  return batchPrompt(input, "Continue corrigindo");
}

export function batchCaveatsPrompt(input: BatchPromptInput) {
  return batchPrompt(input, "", true);
}

export function batchRetryPrompt(input: BatchPromptInput) {
  return batchPrompt(input, "Tente de novo corrigindo");
}
