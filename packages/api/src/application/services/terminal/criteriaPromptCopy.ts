import type { CriteriaDiscardReason } from "../../terminal/acceptanceCriteria";

export { criteriaAdjustMessage, criteriaApprovedMessage } from "./directPromptCopy";

type DiscardInput = { reason: CriteriaDiscardReason; path: string | null; approvedPath?: string };

function discardReason(input: DiscardInput): string {
  if (input.reason === "not_found") return `não encontrei ${input.path}`;
  if (input.reason === "already_approved") return `os critérios deste trabalho já foram aprovados em ${input.approvedPath}; implemente com eles`;
  if (input.reason === "not_direct") return "a rota desta sessão não é Execução direta";
  return "o bloco veio fora do formato";
}

export function criteriaDiscardMessage(input: DiscardInput): string {
  return `A proposta de critérios não foi aceita: ${discardReason(input)}.`;
}
