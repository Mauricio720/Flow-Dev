export type MapProposalDecision = "accepted" | "rejected" | "unchanged";
export type DecisionRuleInput = { decision: MapProposalDecision; reason: string | null; proposalOutcome: string | null; removal: unknown; listHash: string | null };

export const REMOVAL_CHANGED_PROBLEM = "A lista de remoção mudou. Confira os itens antes de aceitar.";

export function decisionProblem(input: DecisionRuleInput): string | null {
  const reasonLength = Array.from(input.reason?.trim() ?? "").length;
  if (input.decision !== "accepted" && (reasonLength < 1 || reasonLength > 500)) return "Informe um motivo de 1 a 500 caracteres.";
  if (input.decision === "unchanged" && input.proposalOutcome !== null) return "Sem mudança manual só está disponível quando não há proposta válida.";
  if (input.decision === "accepted" && needsConfirmation(input) && !hasRemovalHash(input.removal, input.listHash)) return REMOVAL_CHANGED_PROBLEM;
  return null;
}

function needsConfirmation(input: DecisionRuleInput) {
  if (input.proposalOutcome === "removed") return true;
  const items = (input.removal as { items?: unknown } | null)?.items;
  return Array.isArray(items) && items.length > 0;
}

function hasRemovalHash(removal: unknown, listHash: string | null) {
  if (!removal || typeof removal !== "object" || !listHash) return false;
  return "listHash" in removal && (removal as { listHash?: unknown }).listHash === listHash;
}
