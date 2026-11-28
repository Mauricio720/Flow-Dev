const EMPTY_BASE_MESSAGE = "Informe a base do PR.";
const BASE_TOO_LONG_MESSAGE = "A base do PR deve ter no máximo 255 caracteres.";
const SAME_BRANCH_MESSAGE = "A base do PR não pode ser a branch publicada.";
const MAX_BRANCH_LENGTH = 255;

export function baseBranchProblem(input: { baseBranch: string; branch: string }): string | null {
  if (input.baseBranch.length === 0) return EMPTY_BASE_MESSAGE;
  if (input.baseBranch.length > MAX_BRANCH_LENGTH) return BASE_TOO_LONG_MESSAGE;
  if (input.baseBranch === input.branch) return SAME_BRANCH_MESSAGE;
  return null;
}
