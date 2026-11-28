import { requireInside, requireRelativePath } from "../terminal/taskPlanPrompts";
import { CAVEATS_PROMPT, EXECUTE_CONTINUATION, EXECUTE_INITIAL_PROMPT, PARTIAL_REVIEW_NOTE, REVIEW_CONTINUATION, REVIEW_INITIAL_PROMPT } from "./reviewCopy";
import type { ReviewBasis } from "./reviewBasis";
import { DIRECT_EXECUTION_RULE, directReviewContinuation, directReviewInitial } from "./reviewDirectCopy";

type ReviewPromptInput = { folder: string; partial: boolean; basis?: ReviewBasis };
type ExecutePromptInput = { folder: string; reportPath: string; basis?: ReviewBasis };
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
  return partial ? `${prompt} ${PARTIAL_REVIEW_NOTE}` : prompt;
}

export function stageDocumentPath(folder: string) {
  return documentFor(folder);
}

function renderExecutePrompt(template: string, input: ExecutePromptInput) {
  const prompt = template.replaceAll("{caminho}", reportFor(input.folder, input.reportPath)).replaceAll("{documento}", documentFor(input.folder));
  return (input.basis ?? TASKS_BASIS) === TASKS_BASIS ? prompt : `${prompt} ${DIRECT_EXECUTION_RULE}`;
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
